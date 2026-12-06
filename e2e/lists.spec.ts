import { expect, test } from '@playwright/test';
import { addDiscipline, configureList, createList, finishTutorial, selectList, setDisciplineColor, setupList } from './list-flow';

test('corrige o nome de uma disciplina compartilhada e mantém a vez na lista', async ({ page }) => {
  await page.goto('/');
  await setupList(page, 'Principal');
  await addDiscipline(page, 'Redse', 'exatas');
  await finishTutorial(page);

  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await setupList(page, 'Revisão');
  await page.getByRole('button', { name: 'Adicionar a disciplina', exact: true }).click();
  const reuse = page.getByRole('form', { name: 'Reutilizar disciplina' });
  await reuse.getByLabel('Reutilizar disciplina cadastrada').selectOption({ label: 'Redse · Exatas' });
  await reuse.getByRole('button', { name: 'Adicionar à lista' }).click();
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.locator('.toast')).toHaveText('Alterações salvas.');

  await page.getByRole('button', { name: 'Renomear Redse', exact: true }).click();
  const name = page.getByRole('textbox', { name: 'Novo nome de Redse' });
  await name.fill('   ');
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('nome da disciplina');
  await name.fill(' Redes ');
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.getByTestId('sequence-item')).toContainText('Redes');
  await expect(page.getByTestId('sequence-item')).toContainText('Próxima');
  await expect(page.locator('.toast')).toHaveText('Alterações salvas.');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await configureList(page, 'Principal');
  await expect(page.getByTestId('sequence-item')).toContainText('Redes');
});

test('exige o tutorial e libera o Início com uma única disciplina após reabrir', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toBeVisible();
  await expect(page.getByRole('navigation')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Início', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Listas', exact: true })).toBeDisabled();
  const guide = page.getByTestId('onboarding-guide');
  await expect(guide).toContainText('Digite um nome e clique em Criar.');
  await expect(page.getByTestId('onboarding-spotlight')).toBeVisible();

  await createList(page, 'Primeira lista');
  await expect(guide).toContainText('Selecione a lista criada');
  await selectList(page, 'Primeira lista');
  await expect(guide).toContainText('Clique na engrenagem');
  await expect(page.getByRole('button', { name: 'Concluir configuração e abrir o Início' })).toBeDisabled();
  await configureList(page, 'Primeira lista');
  await expect(guide).toContainText('Clique no livro');
  const dialog = page.getByRole('dialog', { name: 'Configurar Primeira lista' });
  const closeButton = dialog.getByRole('button', { name: 'Fechar', exact: true });
  await expect(closeButton).toHaveText('');
  await expect(closeButton).toHaveCSS('border-radius', '50%');
  await expect(closeButton).toHaveCSS('color', 'rgb(180, 35, 24)');
  await expect(dialog.getByRole('button', { name: 'Salvar alterações', exact: true })).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Salvar detalhes', exact: true })).toHaveCount(0);
  await expect(dialog.locator('.about-list-fields label')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Adicionar a disciplina', exact: true })).toHaveText('');
  await expect(dialog.getByRole('button', { name: 'Ordem sugerida', exact: true })).toHaveText('');
  await expect(dialog.getByRole('button', { name: 'Voltar à ordem original', exact: true })).toHaveText('');
  await expect(dialog.getByRole('button', { name: 'Reiniciar rotação pelo primeiro', exact: true })).toHaveText('');
  const actionTops = await dialog.locator('.discipline-toolbar button').evaluateAll((buttons) =>
    buttons.map((button) => button.getBoundingClientRect().top));
  expect(new Set(actionTops).size).toBe(1);
  const nameBox = await dialog.getByLabel('Nome da lista', { exact: true }).boundingBox();
  const colorBox = await dialog.getByLabel('Cor da lista', { exact: true }).boundingBox();
  expect(nameBox?.y).toBe(colorBox?.y);
  await addDiscipline(page, 'Redes', 'exatas');
  await expect(guide).toContainText('cores da lista e da primeira disciplina');
  await expect(page.getByTestId('onboarding-spotlight')).toHaveCount(2);
  await expect(dialog.locator('.toast')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 480 });
  expect(await dialog.evaluate((element: HTMLDialogElement) => element.scrollHeight > element.clientHeight)).toBe(true);
  const closeBeforeScroll = await closeButton.boundingBox();
  await dialog.evaluate((element: HTMLDialogElement) => { element.scrollTop = element.scrollHeight; });
  const closeAfterScroll = await closeButton.boundingBox();
  await expect(closeButton).toBeVisible();
  expect(closeAfterScroll?.y).toBeCloseTo(closeBeforeScroll!.y, 0);
  await finishTutorial(page);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sessão planejada' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  const guideToStudy = page.getByRole('complementary', { name: 'Sua primeira sessão' });
  await expect(guideToStudy).toContainText('Iniciar sessão');
  await expect(guideToStudy).toContainText('Concluir sessão');
  await expect(guideToStudy).toContainText('Histórico');
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const startButton = page.getByRole('button', { name: 'Iniciar sessão', exact: true });
  await startButton.focus();
  await expect(startButton).toBeFocused();
  await page.keyboard.press('Enter');
  const start = page.getByRole('dialog', { name: 'Iniciar sessão' });
  await start.getByLabel('Tópico', { exact: true }).fill('Modelo OSI');
  await start.getByRole('button', { name: 'Iniciar estudo' }).click();
  await page.getByRole('button', { name: 'Encerrar a sessão', exact: true }).click();
  const ending = page.getByRole('dialog', { name: 'Encerrar sessão' });
  await ending.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('teorica');
  await ending.getByLabel('Notas').fill('Revisar a camada de transporte.');
  await ending.getByRole('button', { name: 'Concluir sessão', exact: true }).click();
  await expect(page.getByText('Abra o cartão da sessão no Histórico', { exact: false })).toBeVisible();
  await expect(guideToStudy).toHaveCount(0);
  await page.getByRole('button', { name: 'Modelo OSI', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Detalhes da sessão' })).toContainText('Revisar a camada de transporte.');
});

test('revisa a ordem, compartilha cores e escolhe o sucessor ao remover o pendente', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await setupList(page, 'Lista principal');
  await addDiscipline(page, 'Redes', 'exatas');
  await addDiscipline(page, 'Português', 'humanas');
  await addDiscipline(page, 'Matemática', 'exatas');

  const sequence = page.getByTestId('sequence-item');
  await expect(sequence).toHaveCount(3);
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Português');
  await expect(sequence.nth(2)).toContainText('Matemática');

  await page.getByRole('button', { name: 'Ordem sugerida', exact: true }).click();
  const toast = page.locator('.toast');
  await expect(toast).toHaveText('Ordem sugerida aplicada.');
  await expect(toast).toHaveCount(0, { timeout: 3500 });
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Matemática');
  await expect(sequence.nth(2)).toContainText('Português');

  await page.getByRole('button', { name: 'Mover Português para cima' }).click();
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Português');
  await expect(sequence.nth(2)).toContainText('Matemática');
  await expect(sequence.nth(0)).toContainText('Próxima');

  await page.getByRole('button', { name: 'Ordem sugerida', exact: true }).click();
  await page.getByRole('button', { name: 'Voltar à ordem original', exact: true }).click();
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Português');
  await expect(sequence.nth(2)).toContainText('Matemática');

  await sequence.nth(2).dragTo(sequence.nth(1));
  await expect(sequence.nth(0)).toContainText('Redes');
  await expect(sequence.nth(1)).toContainText('Matemática');
  await expect(sequence.nth(2)).toContainText('Português');
  await page.getByRole('button', { name: 'Mover Português para cima' }).click();
  await expect(sequence.nth(1)).toContainText('Português');

  await setDisciplineColor(page, 'Português', '#a1b2c3');
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');
  await finishTutorial(page);
  await expect(page.getByRole('heading', { name: 'Redes', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await setupList(page, 'Revisão');
  await page.getByRole('button', { name: 'Adicionar a disciplina', exact: true }).click();
  const reuse = page.getByRole('form', { name: 'Reutilizar disciplina' });
  await reuse.getByLabel('Reutilizar disciplina cadastrada').selectOption({ label: 'Português · Humanas' });
  await reuse.getByRole('button', { name: 'Adicionar à lista' }).click();
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');

  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.locator('.toast')).toHaveText('Alterações salvas.');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Português', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await configureList(page, 'Revisão');
  await expect(page.getByLabel('Cor de Português', { exact: true })).toHaveValue('#a1b2c3');
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();

  await selectList(page, 'Lista principal');
  await configureList(page, 'Lista principal');
  await page.getByRole('button', { name: 'Remover Redes da lista' }).click();
  await expect(page.getByTestId('sequence-item').nth(0)).toContainText('Português');
  await expect(page.getByTestId('sequence-item').nth(0)).toContainText('Próxima');
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.locator('.toast')).toHaveText('Alterações salvas.');
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Português', exact: true })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});

test('mantém uma lista ativa vazia após o tutorial e o recarregamento', async ({ page }) => {
  await page.goto('/');
  await setupList(page, 'Inicial');
  await addDiscipline(page, 'História', 'humanas');
  await finishTutorial(page);

  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await createList(page, 'Lista vazia');
  await selectList(page, 'Lista vazia');
  await page.getByRole('button', { name: 'Início', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nenhuma disciplina na lista ativa' })).toBeVisible();
  await expect(page.getByText('Lista vazia', { exact: true }).first()).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nenhuma disciplina na lista ativa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Configure sua primeira lista' })).toHaveCount(0);
});

test('cria sem ativar, confirma no rádio e exclui pela lixeira', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await setupList(page, 'Lista inicial');
  await addDiscipline(page, 'História', 'humanas');
  await finishTutorial(page);
  await page.getByRole('button', { name: 'Listas', exact: true }).click();
  await createList(page, 'Segunda lista');
  const first = page.getByRole('radio', { name: 'Lista inicial' });
  const second = page.getByRole('radio', { name: 'Segunda lista' });
  await expect(first).toBeChecked();
  await expect(second).not.toBeChecked();
  await expect(page.getByRole('form', { name: 'Cadastrar disciplina' })).toHaveCount(0);

  await second.focus();
  await page.keyboard.press('Space');
  await page.getByRole('dialog', { name: 'Selecionar lista' }).getByRole('button', { name: 'Fechar' }).click();
  await expect(first).toBeChecked();
  await selectList(page, 'Segunda lista');
  const deleteButton = page.getByRole('button', { name: 'Excluir Segunda lista' });
  await expect(deleteButton).toHaveCSS('background-color', 'rgb(180, 35, 24)');
  await expect(deleteButton).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(deleteButton).toHaveCSS('justify-self', 'end');
  await deleteButton.click();
  const confirmDelete = page.getByRole('dialog', { name: 'Excluir lista' }).getByRole('button', { name: 'Excluir', exact: true });
  await confirmDelete.click();
  await expect(second).toHaveCount(0);
  await expect(first).not.toBeChecked();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nenhuma lista selecionada' })).toBeVisible();
});
