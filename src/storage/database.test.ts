import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildSmokeSession,
  createSmokeSession,
  EstudoRotativoDatabase,
  listSessions,
  versionOneStores,
} from './database';
import { applyInitialImport, prepareInitialImport } from './initialImport';
import { clearWorkspace, createDiscipline, createList, deleteList, loadWorkspace, saveListConfiguration } from './workspace';
import { completeSession } from './sessions';
import { sendQueuedSessions } from './sessionOutbox';
import { sendQueuedCreations, type CreationPayload } from './creationOutbox';
import { integrateNewRecords, parseRevisionPage, receiveWorkspaceRevisions } from './workspaceRevisions';

const databaseNames = new Set<string>();

function testName(name: string) {
  const fullName = `estudo-rotativo-test-${name}-${crypto.randomUUID()}`;
  databaseNames.add(fullName);
  return fullName;
}

async function openLegacyDatabase(name: string) {
  const legacy = new Dexie(name);
  legacy.version(1).stores(versionOneStores);
  await legacy.open();
  return legacy;
}

afterEach(async () => {
  await Promise.all([...databaseNames].map((name) => Dexie.delete(name)));
  databaseNames.clear();
});

describe('armazenamento local', () => {
  it('recupera um registro com o mesmo ID após fechar e reabrir o banco', async () => {
    const name = testName('reabertura');
    const firstConnection = new EstudoRotativoDatabase(name);
    const saved = await createSmokeSession(firstConnection, Date.UTC(2026, 11, 3, 12));
    firstConnection.close();

    const secondConnection = new EstudoRotativoDatabase(name);
    const restored = await listSessions(secondConnection);

    expect(restored).toEqual([saved]);
    expect(restored[0].id).toBe(saved.id);
    expect(secondConnection.verno).toBe(7);
    secondConnection.close();
  });

  it('migra da versão 1 sem alterar o registro e preserva a ordem original da lista', async () => {
    const name = testName('migracao');
    const legacy = await openLegacyDatabase(name);
    const saved = buildSmokeSession(Date.UTC(2026, 11, 3, 12));
    const listItem = { id: 'item-1', listId: 'lista-1', disciplineId: 'disciplina-1', position: 2 };
    await legacy.table('sessions').add(saved);
    await legacy.table('listItems').add(listItem);
    legacy.close();

    const migrated = new EstudoRotativoDatabase(name);
    await migrated.open();

    expect(migrated.verno).toBe(7);
    expect(await migrated.sessions.get(saved.id)).toEqual(saved);
    expect(await migrated.listItems.get(listItem.id)).toEqual({ ...listItem, originalPosition: 2 });
    expect(await migrated.preferences.count()).toBe(0);
    migrated.close();
  });

  it('reenvia exatamente a mesma sessão após uma resposta perdida e preserva as pendências', async () => {
    const name = testName('envio-de-sessao');
    const target = new EstudoRotativoDatabase(name);
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);
    const draft = { ...buildSmokeSession(), status: 'aberta' as const };
    await target.sessions.add(draft);
    await completeSession(target, draft.id, 'teorica', 'Notas salvas', null, null);
    await completeSession(target, draft.id, 'teorica', 'Tentativa repetida', null, null);
    const queued = await target.sessionOutbox.get(draft.id);
    expect(queued).toMatchObject({ accountId: binding.accountId, session: { id: draft.id, notes: 'Notas salvas' } });
    await expect(sendQueuedSessions(target, binding, async () => {
      throw new Error('Resposta perdida');
    })).rejects.toThrow('Resposta perdida');
    target.close();

    const reopened = new EstudoRotativoDatabase(name);
    await sendQueuedSessions(reopened, binding, async (operation) => {
      expect(operation).toEqual(queued);
      return 'dependency_missing';
    });
    expect(await reopened.sessionOutbox.count()).toBe(1);
    await sendQueuedSessions(reopened, binding, async (operation) => {
      expect(operation).toEqual(queued);
      return 'accepted';
    });
    expect(await reopened.sessionOutbox.count()).toBe(0);
    expect(await reopened.sessions.get(draft.id)).toMatchObject({ notes: 'Notas salvas' });
    reopened.close();
  });

  it('envia novas disciplinas antes da lista e repete a lista com o mesmo conteúdo', async () => {
    const name = testName('envio-de-lista');
    const target = new EstudoRotativoDatabase(name);
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);
    const list = await createList(target, 'Lista original');
    const discarded = await createList(target, 'Lista descartada');
    await deleteList(target, discarded.id);
    const discipline = { id: crypto.randomUUID(), name: 'Redes', color: '#165944', category: 'exatas' as const, createdAt: 0 };
    const item = { id: crypto.randomUUID(), listId: list.id, disciplineId: discipline.id, position: 0, originalPosition: 0 };
    await saveListConfiguration(target, list.id, 'Lista pronta', list.color, [item], [discipline], item.id);

    const sent: CreationPayload[] = [];
    await expect(sendQueuedCreations(target, binding, async (_account, payload) => {
      sent.push(payload);
      if (payload.kind === 'lists') throw new Error('Resposta perdida');
      return 'accepted';
    })).rejects.toThrow('Resposta perdida');
    expect(sent.map(({ kind }) => kind)).toEqual(['disciplines', 'lists']);
    expect(sent[1]).toMatchObject({ record: { name: 'Lista pronta', pendingItemId: item.id }, items: [item] });
    await target.studyLists.update(list.id, { name: 'Edição posterior' });
    target.close();

    const reopened = new EstudoRotativoDatabase(name);
    await sendQueuedCreations(reopened, binding, async (account, payload) => {
      expect(account).toBe(binding.accountId);
      expect(payload).toEqual(sent[1]);
      return 'accepted';
    });
    expect(await reopened.creationOutbox.count()).toBe(0);
    expect(await reopened.studyLists.get(list.id)).toMatchObject({ name: 'Edição posterior' });
    reopened.close();
  });

  it('retoma a leitura de revisões após falha sem alterar o espaço de estudo', async () => {
    const name = testName('revisoes-remotas');
    const firstConnection = new EstudoRotativoDatabase(name);
    const list = await createList(firstConnection, 'Nome editado no aparelho');
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await firstConnection.initialImports.add(binding);

    const page = (cursor: string, hasMore: boolean) => ({
      version: 1, cursor, hasMore, revisions: [{
        revision: cursor,
        changes: [{ kind: 'lists', id: list.id, value: { ...list, name: 'Nome da conta' } }],
      }],
    });
    await expect(receiveWorkspaceRevisions(firstConnection, binding, async (_account, after) => {
      if (after !== '0') throw new Error('Rede indisponível');
      return parseRevisionPage(page('1', true), after);
    })).rejects.toThrow('Rede indisponível');
    firstConnection.close();

    const reopened = new EstudoRotativoDatabase(name);
    const saved = await reopened.initialImports.get(binding.accountId);
    if (!saved || !('completedAt' in saved)) throw new Error('Vínculo indisponível');
    expect(saved).toEqual({ ...binding, receivedCursor: '1' });
    await receiveWorkspaceRevisions(reopened, saved, async (account, after) => {
      expect(account).toBe(binding.accountId);
      expect(after).toBe('1');
      return parseRevisionPage(page('2', false), after);
    });
    expect(await reopened.receivedRevisions.count()).toBe(2);
    expect(await reopened.initialImports.get(binding.accountId)).toMatchObject({
      receivedCursor: '2', lastRevisionReadAt: expect.any(Number),
    });
    expect(await reopened.studyLists.get(list.id)).toEqual(list);
    await clearWorkspace(reopened);
    expect(await reopened.receivedRevisions.count()).toBe(0);
    reopened.close();
  });

  it('rejeita lacunas, cursores divergentes e páginas sem progresso', () => {
    expect(() => parseRevisionPage({ version: 1, cursor: '2', hasMore: false, revisions: [{
      revision: '2', changes: [{ kind: 'activeListId', value: null }],
    }] }, '0')).toThrow();
    expect(() => parseRevisionPage({ version: 1, cursor: '1', hasMore: false, revisions: [] }, '0')).toThrow();
    expect(() => parseRevisionPage({ version: 1, cursor: '0', hasMore: true, revisions: [] }, '0')).toThrow();
  });

  it('integra disciplinas e sessões por ID, preservando registros locais e a rotação', async () => {
    const target = new EstudoRotativoDatabase(testName('integracao'));
    const list = await createList(target, 'Lista local');
    const local = await createSmokeSession(target);
    const localDiscipline = await createDiscipline(target, 'História', 'humanas');
    const remoteDiscipline = { ...localDiscipline, id: crypto.randomUUID(), color: '#285a8e' };
    const removedDiscipline = { ...localDiscipline, id: crypto.randomUUID() };
    const remote = {
      ...buildSmokeSession(),
      listId: list.id,
      disciplineId: remoteDiscipline.id,
      rotationCompletion: { generation: list.id, step: 0, itemId: 'item' },
    };
    const removed = buildSmokeSession();
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);

    const through = await receiveWorkspaceRevisions(target, binding, async (_account, after) => parseRevisionPage({
      version: 1, cursor: '2', hasMore: false, revisions: [
        { revision: '1', changes: [
          { kind: 'disciplines', id: localDiscipline.id, value: { ...localDiscipline, name: 'Nome remoto' } },
          { kind: 'disciplines', id: remoteDiscipline.id, value: remoteDiscipline },
          { kind: 'disciplines', id: removedDiscipline.id, value: removedDiscipline },
          { kind: 'sessions', id: local.id, value: { ...local, notes: 'Notas remotas' } },
          { kind: 'sessions', id: remote.id, value: remote },
          { kind: 'sessions', id: removed.id, value: removed },
        ] },
        { revision: '2', changes: [
          { kind: 'sessions', id: removed.id, value: null },
          { kind: 'disciplines', id: removedDiscipline.id, value: null },
        ] },
      ],
    }, after));
    await integrateNewRecords(target, binding, through);
    await integrateNewRecords(target, binding, through);
    expect(await target.sessions.count()).toBe(2);
    expect(await target.sessions.get(remote.id)).toEqual(remote);
    expect(await target.sessions.get(local.id)).toEqual(local);
    expect(await target.disciplines.count()).toBe(2);
    expect(await target.disciplines.get(localDiscipline.id)).toEqual(localDiscipline);
    expect(await target.disciplines.get(remoteDiscipline.id)).toEqual(remoteDiscipline);
    expect(await target.studyLists.get(list.id)).toEqual(list);
    expect(await target.receivedRevisions.count()).toBe(2);
    target.close();
  });

  it('integra uma lista completa quando seus vínculos chegam e respeita exclusões locais', async () => {
    const target = new EstudoRotativoDatabase(testName('listas-remotas'));
    const existing = await createList(target, 'Lista ativa local');
    const localDiscipline = await createDiscipline(target, 'Geografia', 'humanas');
    const deleted = await createList(target, 'Lista excluída', '#165944', 1, { activate: false });
    await deleteList(target, deleted.id);

    const listId = crypto.randomUUID();
    const disciplineId = crypto.randomUUID();
    const item = { id: crypto.randomUUID(), listId, disciplineId, position: 0, originalPosition: 2 };
    const nextItem = { ...item, id: crypto.randomUUID(), disciplineId: localDiscipline.id, position: 1, originalPosition: 0 };
    const remote = {
      ...existing, id: listId, name: 'Lista recebida', pendingItemId: item.id,
      rotationTurn: { generation: listId, step: 4 },
    };
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);
    const first = await receiveWorkspaceRevisions(target, binding, async (_account, after) => parseRevisionPage({
      version: 1, cursor: '1', hasMore: false, revisions: [{ revision: '1', changes: [
        { kind: 'lists', id: existing.id, value: { ...existing, name: 'Nome remoto' } },
        { kind: 'lists', id: deleted.id, value: deleted },
        { kind: 'lists', id: listId, value: remote },
        { kind: 'listItems', id: nextItem.id, value: nextItem },
        { kind: 'listItems', id: item.id, value: item },
        { kind: 'activeListId', value: listId },
      ] }],
    }, after));
    await integrateNewRecords(target, binding, first);
    expect(await target.studyLists.get(listId)).toBeUndefined();
    expect(await target.listItems.count()).toBe(0);
    expect((await loadWorkspace(target)).activeListId).toBe(existing.id);

    const second = await receiveWorkspaceRevisions(target, { ...binding, receivedCursor: first }, async (_account, after) => parseRevisionPage({
      version: 1, cursor: '2', hasMore: false, revisions: [{ revision: '2', changes: [{
        kind: 'disciplines', id: disciplineId,
        value: { id: disciplineId, name: 'História', category: 'humanas', color: '#165944', createdAt: 1 },
      }] }],
    }, after));
    await integrateNewRecords(target, binding, second);
    await integrateNewRecords(target, binding, second);
    expect(await target.studyLists.get(listId)).toEqual(remote);
    expect(await target.listItems.orderBy('[listId+position]').toArray()).toEqual([item, nextItem]);
    expect(await target.studyLists.get(existing.id)).toEqual(existing);
    expect(await target.studyLists.get(deleted.id)).toBeUndefined();
    expect((await loadWorkspace(target)).activeListId).toBe(listId);
    target.close();
  });

  it('mantém a sessão aberta e aplica a seleção mais recente ao concluí-la após reabrir', async () => {
    const name = testName('selecao-da-conta');
    const target = new EstudoRotativoDatabase(name);
    const local = await createList(target, 'Lista local');
    const remote = await createList(target, 'Lista da conta', '#165944', 1, { activate: false });
    const draft = { ...buildSmokeSession(), status: 'aberta' as const };
    await target.sessions.add(draft);
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);

    const through = await receiveWorkspaceRevisions(target, binding, async (_account, after) => parseRevisionPage({
      version: 1, cursor: '2', hasMore: false, revisions: [
        { revision: '1', changes: [{ kind: 'activeListId', value: null }] },
        { revision: '2', changes: [{ kind: 'activeListId', value: remote.id }] },
      ],
    }, after));
    await integrateNewRecords(target, binding, through);
    await integrateNewRecords(target, binding, '1');
    expect((await loadWorkspace(target)).activeListId).toBe(local.id);
    target.close();

    const reopened = new EstudoRotativoDatabase(name);
    await completeSession(reopened, draft.id, 'teorica', '', null, null);
    expect((await loadWorkspace(reopened)).activeListId).toBe(remote.id);
    const next = await receiveWorkspaceRevisions(reopened, { ...binding, receivedCursor: through }, async (_account, after) =>
      parseRevisionPage({ version: 1, cursor: '3', hasMore: false, revisions: [
        { revision: '3', changes: [{ kind: 'activeListId', value: null }] },
      ] }, after));
    await integrateNewRecords(reopened, binding, next);
    expect((await loadWorkspace(reopened)).activeListId).toBeNull();
    reopened.close();
  });

  it('aplica a rotação remota somente após liberar a sessão e o envio local', async () => {
    const target = new EstudoRotativoDatabase(testName('rotacao-remota'));
    const list = await createList(target, 'Lista local');
    const first = { id: 'item-1', listId: list.id, disciplineId: 'disciplina-1', position: 0, originalPosition: 0 };
    const second = { ...first, id: 'item-2', disciplineId: 'disciplina-2', position: 1, originalPosition: 1 };
    await target.listItems.bulkAdd([first, second]);
    await target.studyLists.update(list.id, { pendingItemId: first.id });
    const draft = { ...buildSmokeSession(), status: 'aberta' as const };
    await target.sessions.add(draft);
    const binding = { accountId: 'conta-a', completedAt: 1 };
    await target.initialImports.add(binding);

    const remoteTurn = { generation: list.id, step: 3 };
    const through = await receiveWorkspaceRevisions(target, binding, async (_account, after) => parseRevisionPage({
      version: 1, cursor: '1', hasMore: false, revisions: [{ revision: '1', changes: [
        { kind: 'lists', id: list.id, value: { ...list, name: 'Nome remoto', pendingItemId: second.id, rotationTurn: remoteTurn } },
        ...[first, second].map((item) => ({ kind: 'listItems', id: item.id, value: item })),
      ] }],
    }, after));
    await integrateNewRecords(target, binding, through);
    expect(await target.studyLists.get(list.id)).toMatchObject({ pendingItemId: first.id });

    await target.sessions.delete(draft.id);
    const queued = { ...buildSmokeSession(), listId: list.id,
      rotationCompletion: { generation: list.id, step: 0, itemId: first.id } };
    await target.sessionOutbox.add({ sessionId: queued.id, accountId: binding.accountId, session: queued });
    await integrateNewRecords(target, binding, through);
    expect(await target.studyLists.get(list.id)).toMatchObject({ pendingItemId: first.id });

    await sendQueuedSessions(target, binding, async () => 'accepted');
    await target.listItems.update(second.id, { position: 0 });
    await target.listItems.update(first.id, { position: 1 });
    await integrateNewRecords(target, binding, through);
    expect(await target.studyLists.get(list.id)).toMatchObject({ pendingItemId: first.id });

    await target.listItems.bulkPut([first, second]);
    await integrateNewRecords(target, binding, through);
    expect(await target.studyLists.get(list.id)).toEqual({
      ...list, pendingItemId: second.id, rotationTurn: remoteTurn,
    });

    const advancedLocally = { pendingItemId: first.id, rotationTurn: { ...remoteTurn, step: 4 } };
    await target.studyLists.update(list.id, advancedLocally);
    const next = await receiveWorkspaceRevisions(target, { ...binding, receivedCursor: through }, async (_account, after) =>
      parseRevisionPage({ version: 1, cursor: '2', hasMore: false, revisions: [
        { revision: '2', changes: [{ kind: 'lists', id: list.id,
          value: { ...list, pendingItemId: second.id, rotationTurn: remoteTurn } }] },
      ] }, after));
    await integrateNewRecords(target, binding, next);
    expect(await target.studyLists.get(list.id)).toMatchObject(advancedLocally);
    target.close();
  });

  it('preserva o envio inicial após reabertura e gravações concorrentes', async () => {
    const name = testName('envio-inicial');
    const firstTab = new EstudoRotativoDatabase(name);
    const secondTab = new EstudoRotativoDatabase(name);
    const list = await createList(firstTab, 'Minha lista');
    const completed = await createSmokeSession(firstTab);
    const draft = { ...buildSmokeSession(), status: 'aberta' as const, notes: 'Rascunho' };
    await firstTab.sessions.add(draft);

    const [first, second] = await Promise.all([
      prepareInitialImport(firstTab, 'conta-a'),
      prepareInitialImport(secondTab, 'conta-a'),
    ]);
    expect(first).toEqual(second);
    expect(first.payload).toMatchObject({
      lists: [list],
      activeListId: list.id,
      sessions: [completed],
    });
    expect(await firstTab.sessions.get(draft.id)).toEqual(draft);
    await firstTab.sessions.update(completed.id, { notes: 'Edição posterior' });
    firstTab.close();
    secondTab.close();

    const reopened = new EstudoRotativoDatabase(name);
    expect(await prepareInitialImport(reopened, 'conta-a')).toEqual(first);
    await expect(prepareInitialImport(reopened, 'conta-b')).rejects.toThrow();

    const remoteList = { ...list, id: crypto.randomUUID(), name: 'Lista da conta' };
    const snapshot = {
      ...first.payload,
      lists: [{ ...list, name: 'Minha lista - local' }, remoteList],
      activeListId: remoteList.id,
    };
    await applyInitialImport(reopened, first, snapshot);
    await applyInitialImport(reopened, first, snapshot);
    expect(await reopened.initialImports.get('conta-a')).toEqual({
      accountId: 'conta-a', completedAt: expect.any(Number),
    });
    expect(await reopened.sessions.get(completed.id)).toMatchObject({ notes: 'Edição posterior' });
    expect(await reopened.sessions.get(draft.id)).toEqual(draft);
    expect((await loadWorkspace(reopened)).activeListId).toBe(list.id);
    expect(await reopened.studyLists.get(list.id)).toMatchObject({ name: 'Minha lista - local' });
    await completeSession(reopened, draft.id, 'teorica', draft.notes, null, null);
    expect((await loadWorkspace(reopened)).activeListId).toBe(remoteList.id);
    await clearWorkspace(reopened);
    expect(await reopened.initialImports.count()).toBe(0);
    reopened.close();
  });

  it('mantém a base da versão 1 legível quando a migração falha', async () => {
    const name = testName('falha-migracao');
    const legacy = await openLegacyDatabase(name);
    const saved = buildSmokeSession(Date.UTC(2026, 11, 3, 12));
    await legacy.table('sessions').add(saved);
    legacy.close();

    const failingMigration = new Dexie(name);
    failingMigration.version(1).stores(versionOneStores);
    failingMigration
      .version(2)
      .stores({ ...versionOneStores, preferences: '&key' })
      .upgrade(() => {
        throw new Error('Falha simulada durante a migração');
      });

    await expect(failingMigration.open()).rejects.toThrow('Falha simulada durante a migração');
    failingMigration.close();

    const preserved = await openLegacyDatabase(name);
    expect(preserved.verno).toBe(1);
    expect(await preserved.table('sessions').get(saved.id)).toEqual(saved);
    preserved.close();
  });

  it('gera IDs estáveis e distintos sem depender dos horários da sessão', () => {
    const now = Date.UTC(2026, 11, 3, 12);
    const first = buildSmokeSession(now);
    const second = buildSmokeSession(now);

    expect(first.id).not.toBe(second.id);
    expect(first.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.registeredAt).toBe(now);
    expect(first.startedAt).toBe('2026-12-03T11:55:00.000Z');
    expect(first.endedAt).toBe('2026-12-03T12:00:00.000Z');
  });
});
