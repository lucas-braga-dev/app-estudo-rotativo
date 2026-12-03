import { expect, test } from '@playwright/test';
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const distribution = path.join(root, 'dist');

async function useBuild(folder: string) {
  await rm(distribution, { recursive: true, force: true });
  await cp(path.join(root, '.artifacts', folder), distribution, { recursive: true });
}

test('preserva o registro ao reabrir offline e ao atualizar a PWA', async ({ page, context }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin !== 'http://127.0.0.1:4173') externalRequests.push(request.url());
  });

  await useBuild('pwa-v1');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Seu estudo continua de onde você parou.' })).toBeVisible();
  await expect(page.getByTestId('build-version')).toHaveText('Build w1-v1');

  await page.getByRole('button', { name: 'Salvar registro de verificação' }).click();
  await expect(page.getByTestId('session-count')).toHaveText('1 registro local recuperado.');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByTestId('session-count')).toHaveText('1 registro local recuperado.');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Sem conexão — os dados locais continuam disponíveis')).toBeVisible();
  await expect(page.getByTestId('session-count')).toHaveText('1 registro local recuperado.');
  await expect(page.getByText('Último tópico: Registro fictício de verificação')).toBeVisible();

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

  await expect(page.getByTestId('build-version')).toHaveText('Build w1-v2');
  await expect(page.getByTestId('session-count')).toHaveText('1 registro local recuperado.');
  await expect(page.getByText('Último tópico: Registro fictício de verificação')).toBeVisible();
  expect(externalRequests).toEqual([]);
});
