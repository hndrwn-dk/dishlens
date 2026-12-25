import { expect, Page, test } from '@playwright/test';
import { addIngredients, avoid, choosePhoto, ingredient, kitchenCard, makeRecipes, photo, recipeCard } from './helpers';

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

  await choosePhoto(page, await photo(page, 1200, 900));
  await expect(ingredient(page, 'peanuts')).toContainText('not used');
  await makeRecipes(page);
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(recipeCard(page, 'Peanut Noodles')).toHaveCount(0);
  await expect(page.getByRole('article').getByText('5 servings')).toHaveCount(3);

  await page.reload();
  await expect(card.getByText('Cooking for 5')).toBeVisible();
  await expect(card.getByRole('list', { name: 'Foods you avoid' })).toHaveText('Peanuts');
});

test('keen cook: no setup, swaps an ingredient and cooks to the end', async ({ page }) => {
  await page.goto('/');
  await choosePhoto(page, await photo(page, 1200, 900));
  await ingredient(page, 'tofu').getByRole('button', { name: 'sure? Confirm tofu' }).click();
  await addIngredients(page, 'broccoli, rice');
  await expect(ingredient(page, 'broccoli')).toBeVisible();
  await makeRecipes(page);
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Swap broccoli' }).click();
  await page.getByLabel('Replace with:').fill('green beans');
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await recipeCard(page, 'Tofu Stir-fry with green beans').getByRole('button', { name: 'Cook this' }).click();
  await page.getByRole('button', { name: 'Next step' }).click();
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText('Step 3 of 3')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: 'Dinner ideas' })).toBeInViewport();
});

test('healthy eater: vegetarian, more protein, keyboard only', async ({ page }) => {
  // Playwright takes a moment to start watching for file pickers, so start before the key press.
  page.on('filechooser', () => {});
  await page.goto('/');
  await tabTo(page, 'Add food to avoid');
  await page.keyboard.press('Enter');
  await tabTo(page, 'Vegetarian');
  await page.keyboard.press('Space');
  await tabTo(page, 'None', 'radio');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'More protein' })).toBeChecked();
  const button = page.getByLabel('Choose a photo');
  for (let i = 0; i < 80 && !(await button.evaluate((element) => element === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(button).toBeFocused();
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await chooser).setFiles({ name: 'fridge.jpg', mimeType: 'image/jpeg', buffer: await photo(page, 1200, 900) });
  await expect(ingredient(page, 'egg')).toBeVisible();
  await tabTo(page, 'Make recipes');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('article').getByRole('heading', { level: 3 })).toHaveText([
    'Peanut Noodles',
    'Tofu Stir-fry',
    'Lentil Bowl',
  ]);
});
