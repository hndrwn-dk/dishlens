import { expect, Page } from '@playwright/test';

export const STORAGE_KEY = 'dishlens.kitchen.v1';

export const kitchenCard = (page: Page) => page.getByRole('region', { name: 'My Kitchen' });
export const recipeCard = (page: Page, title: string | RegExp) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name: title }) });

export async function avoid(page: Page, ...labels: string[]) {
  const card = kitchenCard(page);
  await card.getByRole('button', { name: 'Add food to avoid' }).click();
  for (const label of labels) await card.getByRole('button', { name: label, exact: true }).click();
}

export async function addIngredients(page: Page, text: string) {
  await page.getByLabel('Or type ingredients manually:').fill(text);
  await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your ingredients' })).toBeVisible();
}

export async function makeRecipes(page: Page) {
  await page.getByRole('button', { name: 'Generate Recipes' }).click();
  await expect(page.getByRole('heading', { name: 'Your Recipe Options' })).toBeVisible();
}

export async function saveKitchen(page: Page, kitchen: object) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [STORAGE_KEY, JSON.stringify(kitchen)]);
}
