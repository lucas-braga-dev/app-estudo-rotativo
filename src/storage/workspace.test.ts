import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { orderedListItems } from '../domain/rotation';
import { EstudoRotativoDatabase } from './database';
import { completeSession, saveDraft, startSession } from './sessions';
import {
  addDisciplineToList,
  advanceListRotation,
  completeTutorial,
  createDiscipline,
  createList,
  loadWorkspace,
  removeListItem,
  restartListRotation,
  saveListOrder,
  selectList,
  updateDisciplineColor,
  updateListDetails,
} from './workspace';

const databaseNames = new Set<string>();
const connections: EstudoRotativoDatabase[] = [];

function testDatabase(name: string): EstudoRotativoDatabase {
  const fullName = `estudo-rotativo-test-${name}-${crypto.randomUUID()}`;
  databaseNames.add(fullName);
  const connection = new EstudoRotativoDatabase(fullName);
  connections.push(connection);
  return connection;
}

function reopenDatabase(original: EstudoRotativoDatabase): EstudoRotativoDatabase {
  const connection = new EstudoRotativoDatabase(original.name);
  connections.push(connection);
  return connection;
}

afterEach(async () => {
  connections.forEach((connection) => connection.close());
  connections.length = 0;
  await Promise.all([...databaseNames].map((name) => Dexie.delete(name)));
  databaseNames.clear();
});

describe('configuração inicial', () => {
  it('exige uma disciplina, persiste a conclusão e admite lista ativa vazia depois', async () => {
    const firstConnection = testDatabase('tutorial');
    await expect(completeTutorial(firstConnection)).rejects.toThrow('Crie e selecione');
    const list = await createList(firstConnection, 'Primeira lista', '#123456', 10);
    await expect(completeTutorial(firstConnection)).rejects.toThrow('ao menos uma disciplina');

    const discipline = await createDiscipline(firstConnection, 'Redes', 'exatas', '#abcdef', 10);
    await addDisciplineToList(firstConnection, list.id, discipline.id);
    await completeTutorial(firstConnection);
    await updateListDetails(firstConnection, list.id, 'Lista de estudos', '#654321');
    firstConnection.close();

    const reopened = reopenDatabase(firstConnection);
    const restored = await loadWorkspace(reopened);
    expect(restored.tutorialCompleted).toBe(true);
    expect(restored.activeListId).toBe(list.id);
    expect(restored.lists[0]).toMatchObject({ name: 'Lista de estudos', color: '#654321' });
    expect(restored.disciplines[0]).toMatchObject({ id: discipline.id, color: '#abcdef' });

    await removeListItem(reopened, list.id, restored.listItems[0].id);
    const empty = await loadWorkspace(reopened);
    expect(empty.tutorialCompleted).toBe(true);
    expect(empty.activeListId).toBe(list.id);
    expect(empty.listItems).toEqual([]);
    expect(empty.lists[0].pendingItemId).toBeNull();
  });
});

describe('disciplinas compartilhadas e listas independentes', () => {
  it('reutiliza a identidade e a cor sem duplicar o cadastro', async () => {
    const target = testDatabase('compartilhamento');
    const firstList = await createList(target, 'Lista A', '#111111', 1);
    const secondList = await createList(target, 'Lista B', '#222222', 2);
    const discipline = await createDiscipline(target, 'Português', 'humanas', '#333333', 3);

    await addDisciplineToList(target, firstList.id, discipline.id);
    await addDisciplineToList(target, secondList.id, discipline.id);
    await updateDisciplineColor(target, discipline.id, '#a1b2c3');

    const workspace = await loadWorkspace(target);
    expect(workspace.disciplines).toHaveLength(1);
    expect(workspace.listItems).toHaveLength(2);
    expect(workspace.listItems[0].id).not.toBe(workspace.listItems[1].id);
    expect(workspace.listItems.every((item) => item.disciplineId === discipline.id)).toBe(true);
    expect(workspace.disciplines[0].color).toBe('#a1b2c3');
  });

  it('mantém pendência, reordenação e seleção isoladas por lista', async () => {
    const target = testDatabase('independencia');
    const firstList = await createList(target, 'Lista A', '#111111', 1);
    const redes = await createDiscipline(target, 'Redes', 'exatas', '#444444', 10);
    const portugues = await createDiscipline(target, 'Português', 'humanas', '#555555', 10);
    const matematica = await createDiscipline(target, 'Matemática', 'exatas', '#666666', 10);
    for (const discipline of [redes, portugues, matematica]) {
      await addDisciplineToList(target, firstList.id, discipline.id);
    }
    const secondList = await createList(target, 'Lista B', '#222222', 2);
    await addDisciplineToList(target, secondList.id, redes.id);

    let workspace = await loadWorkspace(target);
    let firstItems = orderedListItems(workspace.listItems.filter((item) => item.listId === firstList.id));
    expect(firstItems.map((item) => workspace.disciplines.find((itemDiscipline) =>
      itemDiscipline.id === item.disciplineId)?.name)).toEqual(['Redes', 'Matemática', 'Português']);
    expect(workspace.lists.find((list) => list.id === firstList.id)?.pendingItemId).toBe(firstItems[0].id);

    await saveListOrder(target, firstList.id, [
      firstItems.find((item) => item.disciplineId === redes.id)!.id,
      firstItems.find((item) => item.disciplineId === portugues.id)!.id,
      firstItems.find((item) => item.disciplineId === matematica.id)!.id,
    ]);
    workspace = await loadWorkspace(target);
    firstItems = orderedListItems(workspace.listItems.filter((item) => item.listId === firstList.id));
    expect(firstItems.map((item) => item.disciplineId)).toEqual([redes.id, portugues.id, matematica.id]);

    await advanceListRotation(target, firstList.id);
    const reorderedIds = [firstItems[2].id, firstItems[0].id, firstItems[1].id];
    await saveListOrder(target, firstList.id, reorderedIds);
    await selectList(target, secondList.id);
    await selectList(target, firstList.id);

    workspace = await loadWorkspace(target);
    firstItems = orderedListItems(workspace.listItems.filter((item) => item.listId === firstList.id));
    expect(firstItems.map((item) => item.id)).toEqual(reorderedIds);
    const firstPending = workspace.lists.find((list) => list.id === firstList.id)?.pendingItemId;
    const secondPending = workspace.lists.find((list) => list.id === secondList.id)?.pendingItemId;
    expect(firstPending).toBe(firstItems[2].id);
    expect(secondPending).not.toBe(firstPending);
    expect(workspace.activeListId).toBe(firstList.id);

    await removeListItem(target, firstList.id, firstPending!);
    workspace = await loadWorkspace(target);
    expect(workspace.lists.find((list) => list.id === firstList.id)?.pendingItemId).toBe(firstItems[0].id);
    expect(workspace.lists.find((list) => list.id === secondList.id)?.pendingItemId).toBe(secondPending);

    await restartListRotation(target, firstList.id);
    workspace = await loadWorkspace(target);
    expect(workspace.lists.find((list) => list.id === firstList.id)?.pendingItemId).toBe(firstItems[0].id);
  });
});

describe('sessões concorrentes', () => {
  it('serializa a abertura, bloqueia listas e avança uma única vez', async () => {
    const target = testDatabase('sessao');
    const other = reopenDatabase(target);
    const list = await createList(target, 'Vestibular');
    const redes = await createDiscipline(target, 'Redes', 'exatas');
    const historia = await createDiscipline(target, 'História', 'humanas');
    await addDisciplineToList(target, list.id, redes.id);
    await addDisciplineToList(target, list.id, historia.id);
    await completeTutorial(target);

    const input = { topic: 'Modelo OSI', disciplineId: redes.id, freeDiscipline: '', type: null };
    const attempts = await Promise.allSettled([
      startSession(target, list.id, input),
      startSession(other, list.id, input),
    ]);
    expect(attempts.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    const [session] = await target.sessions.toArray();
    await expect(selectList(other, list.id)).rejects.toThrow('Conclua a sessão');
    await expect(updateListDetails(other, list.id, 'Outra', '#123456')).rejects.toThrow('Conclua a sessão');
    await expect(saveDraft(other, session.id, { notes: 'x'.repeat(501) })).rejects.toThrow('500 caracteres');
    const finish = (connection: EstudoRotativoDatabase) =>
      completeSession(connection, session.id, 'teorica', '', null, null);
    await Promise.all([finish(target), finish(other)]);
    const workspace = await loadWorkspace(other);
    const pending = workspace.listItems.find((item) => item.id === workspace.lists[0].pendingItemId);
    expect(pending?.disciplineId).toBe(historia.id);
    expect(workspace.sessions).toHaveLength(1);
    expect(workspace.sessions[0].status).toBe('concluida');
  });
});
