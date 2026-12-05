import { expect, test } from '@playwright/test';
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addDiscipline, configureList, finishTutorial, setDisciplineColor, setupList } from './list-flow';

const root = fileURLToPath(new URL('..', import.meta.url));
const distribution = path.join(root, 'dist');

async function useBuild(folder: string) {
  await rm(distribution, { recursive: true, force: true });
  await cp(path.join(root, '.artifacts', folder), distribution, { recursive: true });
}

test('preserva tutorial, lista, rotação, cores, histórico e sessão aberta ao reabrir offline e atualizar a PWA', async ({ page, context }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin !== 'http://127.0.0.1:4173') externalRequests.push(request.url());
  });

  await useBuild('pwa-v1');
  await page.goto('/');
  await expect(page.getByTestId('build-version')).toHaveText('Build w2-v1');
  await setupList(page, 'Concursos');
  await addDiscipline(page, 'Redes', 'exatas');
  await addDiscipline(page, 'Português', 'humanas');
  await setDisciplineColor(page, 'Português', '#a1b2c3');
  await finishTutorial(page);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Sem conexão — os dados locais continuam disponíveis')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Lista Concursos' })).toBeVisible();

  await page.getByRole('button', { name: 'Iniciar sessão' }).click();
  await page.getByRole('dialog', { name: 'Iniciar sessão' }).getByLabel('Tópico', { exact: true }).fill('Modelo OSI');
  await page.getByRole('button', { name: 'Iniciar estudo' }).click();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const firstEnding = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await firstEnding.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('teorica');
  await firstEnding.getByLabel('Notas').fill('Revisar camada de transporte.');
  await firstEnding.getByRole('button', { name: 'Concluir sessão' }).click();
  await expect(page.getByRole('heading', { name: 'Português', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar sessão' }).click();
  await page.getByRole('dialog', { name: 'Iniciar sessão' }).getByLabel('Tópico', { exact: true }).fill('Concordância');
  await page.getByRole('button', { name: 'Iniciar estudo' }).click();
  await expect(page.getByRole('region', { name: 'Sessão em andamento' })).toBeVisible();

  await context.setOffline(false);
  await useBuild('pwa-v2');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) throw new Error('Service worker não registrado');
      await registration.update();
    }).catch((error: unknown) => {
      if (error instanceof Error && error.message.includes('Execution context was destroyed')) return;
      throw error;
    }),
  ]);

  await expect(page.getByTestId('build-version')).toHaveText('Build w2-v2');
  await expect(page.getByRole('heading', { name: 'Concordância', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Modelo OSI' }).click();
  await expect(page.getByRole('dialog').getByText('Revisar camada de transporte.')).toBeVisible();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const secondEnding = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await secondEnding.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('pratica');
  await secondEnding.getByRole('button', { name: 'Concluir sessão' }).click();
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await configureList(page, 'Concursos');
  await expect(page.getByRole('dialog').getByLabel('Nome da lista', { exact: true })).toHaveValue('Concursos');
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');
  await expect(page.getByTestId('sequence-item').filter({ hasText: 'Redes' })).toContainText('Próxima');
  expect(externalRequests).toEqual([]);
});
