import { expect, test } from '@playwright/test';
import { addDiscipline, createList, finishTutorial, setDisciplineColor } from './list-flow';

test('exige o tutorial e libera o Início com uma única disciplina após reabrir', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toBeVisible();
  await expect(page.getByRole('navigation')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Início', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Listas', exact: true })).toBeDisabled();

  await createList(page, 'Primeira lista');
  await expect(page.getByRole('button', { name: 'Concluir configuração e abrir o Início' })).toBeDisabled();
  await addDiscipline(page, 'Redes', 'exatas');
  await expect(page.getByRole('button', { name: 'Concluir configuração e abrir o Início' })).toBeEnabled();
  await finishTutorial(page);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sessão planejada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
});

test('revisa a ordem, compartilha cores e escolhe o sucessor ao remover o pendente', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await createList(page, 'Lista principal');
  await addDiscipline(page, 'Redes', 'exatas');
  await addDiscipline(page, 'Português', 'humanas');
  await addDiscipline(page, 'Matemática', 'exatas');

  const sequence = page.getByTestId('sequence-item');
  await expect(sequence).toHaveCount(3);
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Matemática');
  await expect(sequence.nth(2)).toContainText('Português');

  await page.getByRole('button', { name: 'Mover Português para cima' }).click();
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Português');
  await expect(sequence.nth(2)).toContainText('Matemática');
  await expect(sequence.nth(0)).toContainText('Próxima');

  await setDisciplineColor(page, 'Português', '#a1b2c3');
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');
  await finishTutorial(page);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await createList(page, 'Revisão');
  const reuse = page.getByRole('form', { name: 'Reutilizar disciplina' });
  await reuse.getByLabel('Reutilizar disciplina cadastrada').selectOption({ label: 'Português · Humanas' });
  await reuse.getByRole('button', { name: 'Adicionar à lista' }).click();
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Português', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');

  await page.getByRole('button', { name: /Lista principal/ }).click();
  await page.getByRole('button', { name: 'Remover Redes da lista' }).click();
  await expect(page.getByTestId('sequence-item').nth(0)).toContainText('Português');
  await expect(page.getByTestId('sequence-item').nth(0)).toContainText('Próxima');
  await page.getByRole('button', { name: 'Confirmar lista e ir ao Início' }).click();
  await expect(page.getByRole('heading', { name: 'Português', exact: true })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});

test('mantém uma lista ativa vazia após o tutorial e o recarregamento', async ({ page }) => {
  await page.goto('/');
  await createList(page, 'Inicial');
  await addDiscipline(page, 'História', 'humanas');
  await finishTutorial(page);

  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await createList(page, 'Lista vazia');
  await page.getByRole('button', { name: 'Confirmar lista e ir ao Início' }).click();
  await expect(page.getByRole('heading', { name: 'Nenhuma disciplina na lista ativa' })).toBeVisible();
  await expect(page.getByText('Lista vazia', { exact: true }).first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nenhuma disciplina na lista ativa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toHaveCount(0);
});
