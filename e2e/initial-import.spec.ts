import { expect, test } from '@playwright/test';
import type { ImportSnapshot } from '../src/storage/initialImport';
import { addDiscipline, finishTutorial, setupList } from './list-flow';

test('pede confirmação e retoma o primeiro envio depois de reabrir o Perfil', async ({ page }) => {
  const ownerId = crypto.randomUUID();
  const email = 'estudante@example.test';
  const requests: Array<{ p_operation_id: string; p_payload: ImportSnapshot }> = [];

  await page.exposeFunction('mockSupabase', (pathname: string, input: string) => {
    if (pathname === '/auth/v1/otp') return { json: {} };
    if (pathname === '/auth/v1/verify') {
      return { json: {
        access_token: 'test-access', refresh_token: 'test-refresh', token_type: 'bearer',
        expires_in: 3600, user: { id: ownerId, email },
      } };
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

  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Lista Lista da conta' })).toBeVisible();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Lista do aparelho - local', exact: true })).toBeVisible();
});
