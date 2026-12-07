import { expect, test } from '@playwright/test';
import type { ImportSnapshot } from '../src/storage/initialImport';
import { addDiscipline, createList, finishTutorial, setupList } from './list-flow';

test('pede confirmação e retoma o primeiro envio depois de reabrir o Perfil', async ({ page }) => {
  const ownerId = crypto.randomUUID();
  const email = 'estudante@example.test';
  const requests: Array<{ p_operation_id: string; p_payload: ImportSnapshot }> = [];
  const readCursors: string[] = [];
  const sentSessions: unknown[] = [];
  const outgoingOrder: string[] = [];

  await page.exposeFunction('mockSupabase', (pathname: string, input: string) => {
    if (pathname === '/auth/v1/otp') return { json: {} };
    if (pathname === '/auth/v1/verify') {
      return { json: {
        access_token: 'test-access', refresh_token: 'test-refresh', token_type: 'bearer',
        expires_in: 3600, user: { id: ownerId, email },
      } };
    }
    if (pathname === '/rest/v1/rpc/append_workspace_creation') {
      outgoingOrder.push(JSON.parse(input).p_creation.record.name);
      return { json: 'accepted' };
    }
    if (pathname === '/rest/v1/rpc/append_completed_session') {
      outgoingOrder.push('sessão');
      sentSessions.push(JSON.parse(input).p_session);
      return sentSessions.length === 1 ? { status: 503, json: {} } : { json: 'accepted' };
    }
    if (pathname === '/rest/v1/rpc/read_workspace_changes') {
      const { p_after: after } = JSON.parse(input) as { p_after: string };
      readCursors.push(after);
      if (readCursors.length === 2) return { status: 503, json: {} };
      if (after === '2') return { json: { version: 1, cursor: '2', hasMore: false, revisions: [] } };
      const cursor = after === '0' ? '1' : '2';
      const id = 'a0000000-0000-4000-8000-000000000001';
      const disciplineId = 'a0000000-0000-4000-8000-000000000002';
      const listId = 'a0000000-0000-4000-8000-000000000003';
      const itemId = 'a0000000-0000-4000-8000-000000000004';
      return { json: { version: 1, cursor, hasMore: cursor === '1', revisions: [{
        revision: cursor, changes: cursor === '1' ? [{ kind: 'activeListId', value: null }] : [{
          kind: 'disciplines', id: disciplineId, value: {
            id: disciplineId, name: 'Geografia da conta', category: 'humanas',
            color: '#285a8e', createdAt: 1796558400000,
          },
        }, {
          kind: 'lists', id: listId, value: {
            id: listId, name: 'Lista recebida', color: '#165944',
            createdAt: 1796558400000, pendingItemId: itemId,
          },
        }, {
          kind: 'listItems', id: itemId, value: {
            id: itemId, listId, disciplineId, position: 0, originalPosition: 0,
          },
        }, {
          kind: 'activeListId', value: listId,
        }, {
          kind: 'sessions', id, value: {
            id, status: 'concluida', topic: 'Sessão recebida da conta', type: 'teorica',
            startedAt: '2026-12-06T12:00:00.000Z', endedAt: '2026-12-06T12:30:00.000Z',
            startOffset: 180, endOffset: 180, registeredAt: 1796558400000, notes: 'Revisar',
            listId, disciplineId, freeDiscipline: null,
          },
        }],
      }] } };
    }
    if (pathname !== '/rest/v1/rpc/import_initial_workspace') return { status: 404, json: {} };
    const body = JSON.parse(input) as (typeof requests)[number];
    requests.push(body);
    if (requests.length === 1) return { status: 503, json: {} };

    const [local] = body.p_payload.lists;
    const remote = { ...local, id: crypto.randomUUID(), name: 'Lista da conta', pendingItemId: null };
    return { json: {
      ...body.p_payload,
      lists: [{ ...local, name: 'Lista do aparelho - local' }, remote],
      activeListId: remote.id,
    } };
  });
  await page.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    const testWindow = window as typeof window & {
      mockSupabase: (path: string, body: string) => Promise<{ status?: number; json: unknown }>;
    };
    window.fetch = async (input, init) => {
      if (typeof input !== 'string' || !input.startsWith('https://accounts.example.test/')) {
        return nativeFetch(input, init);
      }
      const { status = 200, json } = await testWindow.mockSupabase(new URL(input).pathname, String(init?.body));
      return Response.json(json, { status });
    };
  });

  await page.goto('/');
  await setupList(page, 'Lista do aparelho');
  await addDiscipline(page, 'História', 'humanas');
  await finishTutorial(page);
  await page.getByRole('button', { name: 'Perfil' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  const code = page.getByLabel('Código de acesso');
  await expect(code).toBeVisible();
  await code.fill('123456');
  await page.getByRole('button', { name: 'Confirmar código' }).click();

  const link = page.getByRole('button', { name: 'Vincular dados deste aparelho' });
  const confirm = page.getByRole('button', { name: 'Confirmar vínculo e enviar' });
  await link.click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(confirm).toHaveCount(0);
  expect(requests).toHaveLength(0);
  await link.click();
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir o vínculo');

  await page.reload();
  await page.getByRole('button', { name: 'Perfil' }).click();
  await page.getByRole('button', { name: 'Retomar envio inicial' }).click();
  await expect(page.getByText('Importação inicial concluída em')).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);

  const checkRevisions = page.getByRole('button', { name: 'Consultar revisões da conta' });
  await checkRevisions.click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir a consulta');
  await page.reload();
  await page.getByRole('button', { name: 'Perfil' }).click();
  await checkRevisions.click();
  await expect(page.getByText('Última consulta concluída em')).toBeVisible();
  await expect(page.getByText('Listas, disciplinas e sessões novas ficam disponíveis', { exact: false })).toBeVisible();
  expect(readCursors).toEqual(['0', '1', '1']);

  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Lista Lista recebida' })).toBeVisible();
  await page.getByRole('button', { name: 'Sessão recebida da conta' }).click();
  const details = page.getByRole('dialog');
  await expect(details.getByText('Geografia da conta', { exact: true })).toBeVisible();
  await details.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Lista do aparelho - local', exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Lista recebida', exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Lista recebida', exact: true })).toBeChecked();
  await createList(page, 'Lista nova para enviar');

  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar sessão', exact: true }).click();
  const starting = page.getByRole('dialog', { name: 'Iniciar sessão' });
  await starting.getByLabel('Tópico').fill('Nova sessão para sincronizar');
  await starting.getByRole('button', { name: 'Iniciar estudo' }).click();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const ending = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await ending.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('teorica');
  await ending.getByRole('button', { name: 'Concluir sessão', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Nova sessão para sincronizar' })).toBeVisible();

  await page.getByRole('button', { name: 'Perfil' }).click();
  const outbox = page.getByText('Sessões aguardando envio neste aparelho');
  await expect(outbox).toBeVisible();
  await checkRevisions.click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível concluir a consulta');
  await expect(outbox).toBeVisible();
  await checkRevisions.click();
  await expect(outbox).toHaveCount(0);
  expect(sentSessions).toHaveLength(2);
  expect(sentSessions[1]).toEqual(sentSessions[0]);
  expect(sentSessions[1]).toMatchObject({ topic: 'Nova sessão para sincronizar', status: 'concluida' });
  expect(outgoingOrder).toEqual(['Lista nova para enviar', 'sessão', 'sessão']);
});
