import { expect, test } from '@playwright/test';
import { addDiscipline, finishTutorial, setupList } from './list-flow';

test('oferece orientação e privacidade, inclusive durante uma sessão, e apaga os dados locais com confirmação', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await setupList(page, 'Concursos');
  await addDiscipline(page, 'Redes', 'exatas');
  await finishTutorial(page);

  await page.getByRole('button', { name: 'Ajuda', exact: true }).click();
  await expect(page.getByRole('heading', { name: '1. Configure sua lista' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '2. Inicie uma sessão' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '3. Conclua e corrija o estudo' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '4. Encontre suas notas' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Privacidade e dados locais' })).toBeVisible();
  const folders = page.locator('.help-folder');
  await expect(folders).toHaveCount(5);
  const firstFolder = folders.first();
  await expect(firstFolder).toHaveAttribute('open', '');
  await firstFolder.locator('summary').click();
  await expect(firstFolder).not.toHaveAttribute('open', '');
  await expect(firstFolder.locator('.help-folder-content')).not.toBeVisible();
  await firstFolder.locator('summary').click();
  await expect(firstFolder).toHaveAttribute('open', '');
  await expect(firstFolder.locator('.help-folder-content')).toBeVisible();
  await folders.nth(1).locator('summary').click();
  await expect(folders.nth(1)).toHaveAttribute('open', '');
  const install = page.locator('details').filter({ has: page.getByRole('heading', { name: 'Instalar o Estudo Rotativo' }) });
  await install.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(install).toHaveAttribute('open', '');
  for (const browser of ['Chrome no Android', 'Safari no iPhone ou iPad', 'Chrome no computador', 'Edge no computador']) {
    await expect(install.getByText(browser, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'asher.ren.dev@gmail.com' })).toHaveAttribute('href', 'mailto:asher.ren.dev@gmail.com');

  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);

  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await page.getByRole('button', { name: 'Iniciar sessão', exact: true }).click();
  const start = page.getByRole('dialog', { name: 'Iniciar sessão' });
  await start.getByLabel('Tópico').fill('Modelo OSI');
  await start.getByRole('button', { name: 'Iniciar estudo' }).click();
  await page.getByRole('button', { name: 'Ajuda', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ajuda', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Listas', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Sessão em andamento' })).toBeVisible();

  await page.getByRole('button', { name: 'Ajuda', exact: true }).click();
  await page.getByRole('button', { name: 'Apagar meus dados locais' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Apagar dados locais' });
  await expect(confirmation).toContainText('Os registros já enviados à conta continuam armazenados nela.');
  await confirmation.getByRole('button', { name: 'Apagar definitivamente' }).click();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Concursos', exact: true })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Sessão em andamento' })).toHaveCount(0);
});
