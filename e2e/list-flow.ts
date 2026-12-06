import { expect, type Page } from '@playwright/test';

export async function createList(page: Page, name: string) {
  const form = page.getByRole('form', { name: 'Criar lista' });
  await form.getByLabel('Nome da lista').fill(name);
  await form.getByRole('button', { name: 'Criar', exact: true }).click();
  await expect(page.getByRole('radio', { name, exact: true })).toBeVisible();
}

export async function selectList(page: Page, name: string) {
  const radio = page.getByRole('radio', { name, exact: true });
  await radio.click();
  await page.getByRole('dialog', { name: 'Selecionar lista' }).getByRole('button', { name: 'OK' }).click();
  await expect(radio).toBeChecked();
}

export async function configureList(page: Page, name: string) {
  await page.getByRole('button', { name: `Configurar ${name}`, exact: true }).click();
  await expect(page.getByRole('dialog', { name: `Configurar ${name}` })).toBeVisible();
}

export async function setupList(page: Page, name: string) {
  await createList(page, name);
  await selectList(page, name);
  await configureList(page, name);
}

export async function addDiscipline(page: Page, name: string, category: 'humanas' | 'exatas') {
  await page.getByRole('button', { name: 'Adicionar a disciplina', exact: true }).click();
  await expect(page.getByTestId('onboarding-guide')).toContainText('Informe o nome e escolha se a disciplina é de Humanas ou Exatas.');
  const form = page.getByRole('form', { name: 'Cadastrar disciplina' });
  await form.getByLabel('Nome da disciplina').fill(name);
  await form.getByLabel('Categoria').selectOption(category);
  await form.getByRole('button', { name: 'Cadastrar e adicionar' }).click();
  await expect(page.getByTestId('sequence-item').filter({ hasText: name })).toBeVisible();
}

export async function finishTutorial(page: Page) {
  await page.getByRole('button', { name: 'Pular', exact: true }).click();
  await expect(page.getByTestId('onboarding-guide')).toContainText('Clique em Salvar alterações');
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
  await expect(page.locator('.toast')).toHaveText('Alterações salvas.');
  await expect(page.getByTestId('onboarding-guide')).toContainText('Clique no X para fechar');
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByTestId('onboarding-guide')).toContainText('Clique em Concluir configuração');
  await page.getByRole('button', { name: 'Concluir configuração e abrir o Início' }).click();
  await expect(page.getByTestId('onboarding-guide')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Sessão planejada' })).toBeVisible();
}

export async function setDisciplineColor(page: Page, name: string, color: string) {
  const input = page.getByLabel(`Cor de ${name}`, { exact: true });
  await input.evaluate((element: HTMLInputElement, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, color);
}
