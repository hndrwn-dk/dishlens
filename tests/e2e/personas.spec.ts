import { expect, Page, test } from '@playwright/test';
import { addIngredients, avoid, kitchenCard, makeRecipes, recipeCard } from './helpers';

/** Presses Tab until the control has focus, as someone without a mouse would. */
async function tabTo(page: Page, name: string, role: 'button' | 'radio' | 'textbox' = 'button') {
  const target = page.getByRole(role, { name, exact: true });
  await expect(target).toBeEnabled();
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Could not reach "${name}" with the keyboard`);
}

test('family cook: five people, one child cannot eat peanuts', async ({ page }) => {
  await page.goto('/');
  const card = kitchenCard(page);
  for (let i = 0; i < 3; i++) await card.getByRole('button', { name: 'One more person' }).click();
  await avoid(page, 'Peanuts');
  await card.getByRole('button', { name: 'Done' }).click();

  await addIngredients(page, 'rice, chicken breast');
  await makeRecipes(page);
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(recipeCard(page, 'Peanut Noodles')).toHaveCount(0);
  await expect(page.getByRole('article').getByText('5 servings')).toHaveCount(3);

  await page.reload();
  await expect(card.getByText('5 people · Avoid: Peanuts')).toBeVisible();
});

test('keen cook: no setup, swaps an ingredient and cooks to the end', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'tofu, broccoli');
  await makeRecipes(page);
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Swap broccoli' }).click();
  await page.getByLabel('Replace with:').fill('green beans');
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await recipeCard(page, 'Tofu Stir-fry with green beans').getByRole('button', { name: 'Cook Now' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await expect(page.getByText('Step 3 of 3')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next Step' })).toBeDisabled();
});

test('healthy eater: vegetarian, more protein, keyboard only', async ({ page }) => {
  await page.goto('/');
  await tabTo(page, 'Add food to avoid');
  await page.keyboard.press('Enter');
  await tabTo(page, 'Vegetarian');
  await page.keyboard.press('Space');
  await tabTo(page, 'None', 'radio');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'More protein' })).toBeChecked();
  await tabTo(page, 'Or type ingredients manually:', 'textbox');
  await page.keyboard.type('lentils, tofu');
  await page.keyboard.press('Enter');
  await tabTo(page, 'Generate Recipes');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('article').getByRole('heading', { level: 3 })).toHaveText([
    'Peanut Noodles',
    'Tofu Stir-fry',
    'Lentil Bowl',
  ]);
});
