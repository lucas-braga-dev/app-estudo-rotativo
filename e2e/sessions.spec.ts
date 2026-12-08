import { expect, test, type Page } from '@playwright/test';
import { addDiscipline, createList, finishTutorial, selectList, setupList } from './list-flow';

async function openSession(page: Page, topic: string, discipline?: string) {
  await page.getByRole('button', { name: /Iniciar (sessão|avulsa)/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Iniciar sessão' });
  if (discipline) await dialog.getByRole('combobox', { name: 'Disciplina', exact: true }).selectOption({ label: discipline });
  await dialog.getByLabel('Tópico').fill(topic);
  return dialog;
}

test('oferece todas as disciplinas da lista ao trocar a disciplina sugerida', async ({ page }) => {
  await page.goto('/');
  await setupList(page, 'Concursos');
  await addDiscipline(page, 'Redes', 'exatas');
  await addDiscipline(page, 'Português', 'humanas');
  await addDiscipline(page, 'Matemática', 'exatas');
  await finishTutorial(page);

  const start = await openSession(page, 'Modelo OSI');
  const field = start.getByRole('combobox', { name: 'Disciplina', exact: true });
  await expect(field.locator('option:checked')).toHaveText('Redes');
  await expect(field.getByRole('option')).toHaveText(['Avulsa', 'Redes', 'Português', 'Matemática']);
  await field.selectOption({ label: 'Matemática' });
  await start.getByRole('button', { name: 'Iniciar estudo' }).click();

  await expect(page.getByRole('region', { name: 'Sessão em andamento' })).toContainText('Matemática');
});

test('retoma notas, bloqueia outra aba, corrige meia-noite e preserva a vez no estudo antecipado', async ({ page, context }) => {
  await page.goto('/');
  await setupList(page, 'Concursos');
  await addDiscipline(page, 'Redes', 'exatas');
  await addDiscipline(page, 'Português', 'humanas');
  await finishTutorial(page);
  const second = await context.newPage();
  await second.goto('/');
  const start = await openSession(page, 'Introdução à lógica', 'Português');
  await start.getByRole('button', { name: 'Iniciar estudo' }).click();

  await expect(second.getByRole('region', { name: 'Sessão em andamento' })).toBeVisible();
  await expect(second.getByRole('button', { name: 'Listas', exact: true })).toBeDisabled();

  const current = page.getByRole('region', { name: 'Sessão em andamento' });
  await expect(current.getByLabel('Notas')).toHaveCount(0);
  await current.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const ending = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await ending.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('teorica');
  await ending.getByLabel('Notas').fill('x'.repeat(500));
  await second.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  await expect(second.getByRole('dialog', { name: 'Encerrar sessão' }).getByLabel('Notas')).toBeVisible();
  await page.waitForFunction(() => new Promise<boolean>((resolve, reject) => {
    const request = indexedDB.open('estudo-rotativo');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('sessions');
      const rows = transaction.objectStore('sessions').getAll();
      rows.onsuccess = () => resolve(rows.result.some((session) => session.notes.length === 500));
      rows.onerror = () => reject(rows.error);
      transaction.oncomplete = () => db.close();
    };
  }), undefined, { polling: 50, timeout: 5_000 });
  await page.reload();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  await expect(ending.getByLabel('Notas')).toHaveValue('x'.repeat(500));
  await page.keyboard.press('Escape');
  await expect(ending).toHaveCount(0);
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  await expect(ending.getByLabel('Notas')).toHaveValue('x'.repeat(500));
  await expect(ending.getByRole('combobox', { name: 'Tipo', exact: true })).toHaveValue('teorica');
  await ending.getByRole('button', { name: 'Corrigir intervalo' }).click();
  await ending.getByLabel('Início', { exact: true }).fill('2026-11-24T23:50');
  await ending.getByLabel('Término', { exact: true }).fill('2026-11-24T00:20');
  await ending.getByRole('button', { name: 'Concluir sessão' }).click();
  await expect(ending.getByRole('alert')).toContainText('meia-noite');
  await ending.getByLabel('Término', { exact: true }).fill('2026-11-25T00:20');
  await ending.getByRole('button', { name: 'Concluir sessão' }).click();
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Introdução à lógica' }).locator('.history-stripe'))
    .toHaveCSS('background-image', /25%/);
  await page.getByLabel('Buscar tópico').fill('LOGICA');
  await page.getByRole('combobox', { name: 'Disciplina estudada' }).selectOption('Português');
  await page.getByLabel('Data de início').fill('2026-11-25');
  await expect(page.getByText('Nenhuma sessão corresponde aos filtros.')).toBeVisible();
  await page.getByLabel('Data de início').fill('2026-11-24');
  await page.getByRole('button', { name: 'Introdução à lógica' }).click();
  const detail = page.getByRole('dialog', { name: 'Detalhes da sessão' });
  await expect(detail.getByText('30 min 0 s')).toBeVisible();
  await expect(detail.getByText('x'.repeat(500))).toBeVisible();
  const notesBlock = detail.locator('.history-notes');
  await expect(notesBlock).toBeVisible();
  await expect(notesBlock).toHaveCSS('background-color', 'rgb(240, 244, 239)');
  const notesBox = await notesBlock.boundingBox();
  const detailsBox = await detail.locator('dl').boundingBox();
  expect(notesBox!.y).toBeLessThan(detailsBox!.y);
  await detail.getByRole('button', { name: 'Corrigir horários' }).click();
  await detail.getByLabel('Término').fill('2026-11-25T00:25');
  await detail.getByRole('button', { name: 'Salvar horários' }).click();
  await page.getByRole('button', { name: 'Introdução à lógica' }).click();
  await expect(detail.getByText('35 min 0 s')).toBeVisible();
  await detail.getByRole('button', { name: 'Fechar' }).click();
  const again = await openSession(page, 'Revisão', 'Português');
  await expect(again.getByRole('combobox', { name: 'Tipo', exact: true })).toHaveValue('pratica');
});

test('registra avulsa com nome livre em uma lista vazia', async ({ page }) => {
  await page.goto('/');
  await setupList(page, 'Inicial');
  await addDiscipline(page, 'Redes', 'exatas');
  await finishTutorial(page);
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await createList(page, 'Vazia');
  await selectList(page, 'Vazia');
  await page.getByRole('button', { name: 'Início', exact: true }).click();
  const start = await openSession(page, 'Cores complementares');
  await start.getByLabel('Nome da disciplina avulsa (opcional)').fill('Pintura');
  await start.getByRole('button', { name: 'Iniciar estudo' }).click();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const ending = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await ending.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('pratica');
  await ending.getByRole('button', { name: 'Concluir sessão' }).click();
  const record = page.getByRole('button', { name: 'Cores complementares' });
  await expect(record.locator('.history-stripe')).toHaveCSS('background-color', 'rgb(114, 119, 128)');
  await record.click();
  await expect(page.getByRole('dialog').getByText('Pintura')).toBeVisible();
});
