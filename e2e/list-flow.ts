import { expect, type Page } from '@playwright/test';

export async function createList(page: Page, name: string) {
  const form = page.getByRole('form', { name: 'Criar lista' });
  await form.getByLabel('Nome da lista').fill(name);
  await form.getByRole('button', { name: 'Criar e selecionar' }).click();
  await expect(page.getByRole('form', { name: 'Detalhes da lista' }).getByLabel('Nome da lista')).toHaveValue(name);
}

export async function addDiscipline(page: Page, name: string, category: 'humanas' | 'exatas') {
  const form = page.getByRole('form', { name: 'Cadastrar disciplina' });
  await form.getByLabel('Nome da disciplina').fill(name);
  await form.getByLabel('Categoria').selectOption(category);
  await form.getByRole('button', { name: 'Cadastrar e adicionar' }).click();
  await expect(page.getByTestId('sequence-item').filter({ hasText: name })).toBeVisible();
}

export async function finishTutorial(page: Page) {
  await page.getByRole('button', { name: 'Concluir configuração e abrir o Início' }).click();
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
  await expect(page.getByText('Cor da disciplina salva em todas as listas.')).toBeVisible();
}
