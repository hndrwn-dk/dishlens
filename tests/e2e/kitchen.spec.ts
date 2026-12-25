import { expect, test } from '@playwright/test';
import { addIngredients, avoid, kitchenCard, makeRecipes, recipeCard, saveKitchen, STORAGE_KEY } from './helpers';

test('remembers choices after reopening, folded away', async ({ page }) => {
  await page.goto('/');
  const card = kitchenCard(page);
  await expect(card.getByText('Sent to Google\'s AI to make your recipes. Saved only on this device.')).toBeVisible();
  for (let i = 0; i < 3; i++) await card.getByRole('button', { name: 'One more person' }).click();
  await avoid(page, 'Peanuts');
  await card.getByText('More protein').click();
  await page.reload();
  await expect(card.getByText('Cooking for 5 · More protein')).toBeVisible();
  await expect(card.getByRole('list', { name: 'Foods you avoid' })).toHaveText('Peanuts');
  await expect(card.getByRole('radio', { name: 'More protein' })).toBeHidden();
  await card.getByRole('button', { name: 'Edit' }).click();
  await expect(card.getByRole('radio', { name: 'More protein' })).toBeChecked();
});

test('keeps the household between 1 and 12', async ({ page }) => {
  await saveKitchen(page, { people: 12, avoid: [], custom: [], goal: 'none' });
  await page.goto('/');
  await kitchenCard(page).getByRole('button', { name: 'Edit' }).click();
  await expect(kitchenCard(page).getByRole('button', { name: 'One more person' })).toBeDisabled();
});

test('starts fresh when saved settings are damaged', async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, '{oops'), STORAGE_KEY);
  await page.goto('/');
  await expect(kitchenCard(page).getByText('2', { exact: true })).toBeVisible();
});

test('still works when the browser refuses to save', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('full'); };
    Storage.prototype.getItem = () => { throw new Error('blocked'); };
  });
  await page.goto('/');
  await avoid(page, 'Peanuts');
  await expect(kitchenCard(page).getByRole('alert')).toHaveText('Could not save on this device.');
  await expect(kitchenCard(page).getByRole('button', { name: 'Remove Peanuts' })).toBeVisible();
});

test('follows a change made in another tab', async ({ page, context }) => {
  await page.goto('/');
  await expect(kitchenCard(page)).toBeVisible();
  const other = await context.newPage();
  await other.goto('/');
  await avoid(other, 'Peanuts');
  await expect(kitchenCard(page).getByRole('button', { name: 'Remove Peanuts' })).toBeVisible();
});

test('always sends the saved avoid list, even on a quick first tap', async ({ page }) => {
  await saveKitchen(page, { people: 2, avoid: ['peanuts'], custom: [], goal: 'none' });
  await page.goto('/');
  await addIngredients(page, 'rice');
  const request = page.waitForRequest('**/api/recipes');
  await makeRecipes(page);
  expect((await request).postDataJSON().kitchen.avoid).toEqual(['peanuts']);
});

test('is honest about what Halal and typed foods can promise', async ({ page }) => {
  await page.goto('/');
  const card = kitchenCard(page);
  await card.getByRole('button', { name: 'Halal' }).click();
  await expect(card.getByText("No pork or alcohol. We can't tell if meat is halal-certified.")).toBeVisible();
  await card.getByRole('button', { name: 'Add food to avoid' }).click();
  await card.getByLabel('Another food to avoid').fill('Celery');
  await card.getByLabel('Another food to avoid').press('Enter');
  await expect(card.getByRole('button', { name: 'Remove Celery' })).toBeVisible();
  await expect(card.getByText('Celery: checked by name only')).toBeVisible();
});

test('diets are choices of their own, not foods to avoid', async ({ page }) => {
  await saveKitchen(page, { people: 2, avoid: ['halal', 'peanuts'], custom: [], goal: 'none' }); // chosen before diets moved
  await page.goto('/');
  const card = kitchenCard(page);
  await card.getByRole('button', { name: 'Edit' }).click();
  const diet = card.getByRole('group', { name: 'Diet' });
  await expect(diet.getByRole('button', { name: 'Halal' })).toHaveAttribute('aria-pressed', 'true');
  await expect(diet.getByRole('button', { name: 'Vegetarian' })).toHaveAttribute('aria-pressed', 'false');
  const foods = card.getByRole('group', { name: 'Foods to avoid' });
  await foods.getByRole('button', { name: 'Add food to avoid' }).click();
  await expect(foods.getByRole('button', { name: 'Peanuts', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(foods.getByText(/halal|vegetarian/i)).toHaveCount(0);

  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Swap rice' }).click();
  await page.getByLabel('Replace with:').fill('bacon');
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText(
    "That would add food that doesn't fit your Halal diet. Try another ingredient.",
  );
  await page.keyboard.press('Escape');

  await diet.getByRole('button', { name: 'Halal' }).click();
  await expect(diet.getByRole('button', { name: 'Halal' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('For 2 · Avoid: Peanuts')).toBeVisible();
});

test('typing a food we already know turns on the ready-made choice', async ({ page }) => {
  await page.goto('/');
  await avoid(page);
  const card = kitchenCard(page);
  await card.getByLabel('Another food to avoid').fill('peanut');
  await card.getByLabel('Another food to avoid').press('Enter');
  await expect(card.getByRole('button', { name: 'Peanuts', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(card.getByText('checked by name only')).toBeHidden();
});

test('crosses out ingredients on the avoid list', async ({ page }) => {
  await page.goto('/');
  await avoid(page, 'Peanuts');
  await addIngredients(page, 'rice, peanuts');
  const chip = page.getByRole('list', { name: 'Ingredients', exact: true }).getByRole('listitem').filter({ hasText: 'peanuts' });
  await expect(chip.getByRole('deletion')).toHaveText('peanuts');
  await expect(chip).toContainText('not used');
  await page.getByRole('button', { name: 'Remove rice' }).click();
  await expect(page.getByRole('button', { name: 'Make recipes' })).toBeDisabled();
  await expect(page.getByText('Nothing here fits My Kitchen. Add another ingredient.')).toBeVisible();
});

test('explains a failure and offers to try again', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'outage');
  await page.getByRole('button', { name: 'Make recipes' }).click();
  const alert = page.getByRole('alert').filter({ hasText: 'recipes' });
  await expect(alert).toContainText("We couldn't make recipes just now.");
  const again = page.waitForRequest('**/api/recipes');
  await alert.getByRole('button', { name: 'Try again' }).click();
  await again;
  await expect(alert).toBeVisible();
});

const LIMIT = 'Lots of people are cooking right now. Try again in a minute, or tomorrow if it keeps happening.';

test('says so when the free limit is reached, and keeps the ingredients', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'busyday');
  await page.getByRole('button', { name: 'Make recipes' }).click();
  await expect(page.getByRole('alert').filter({ hasText: LIMIT })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove busyday' })).toBeVisible();
});

test('says so when the free limit is reached during a swap', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'tofu');
  await makeRecipes(page);
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Swap broccoli' }).click();
  await page.getByLabel('Replace with:').fill('busyday');
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText(LIMIT);
});

test('says why when every recipe is hidden', async ({ page }) => {
  await page.goto('/');
  await avoid(page, 'Peanuts');
  await addIngredients(page, 'onlypeanut');
  await page.getByRole('button', { name: 'Make recipes' }).click();
  await expect(page.getByText('Every recipe contained something you avoid (Peanuts). Try adding other ingredients.')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(0);
});

test('re-checks recipes on screen when the avoid list changes', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await expect(recipeCard(page, 'Chicken Rice')).toBeVisible();
  await kitchenCard(page).getByRole('button', { name: 'Vegetarian' }).click();
  await expect(recipeCard(page, 'Chicken Rice')).toHaveCount(0);
  await expect(page.getByText('1 recipe hidden: it contains food that doesn\'t fit your Vegetarian diet.')).toBeVisible();
});

test('stops showing a recipe being cooked when another tab adds a food it contains', async ({ page, context }) => {
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Peanut Noodles').getByRole('button', { name: 'Cook this' }).click();
  await expect(page.getByRole('heading', { name: /^Step \d/ })).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const other = await context.newPage();
  await other.goto('/');
  await avoid(other, 'Peanuts');
  await expect(page.getByRole('heading', { name: /^Step \d/ })).toHaveCount(0);
  const notice = page.getByRole('alert').filter({ hasText: 'Peanut Noodles contains something you avoid (Peanuts).' });
  await expect(notice).toBeInViewport();
  await notice.getByRole('button', { name: 'OK' }).click();
  await expect(notice).toHaveCount(0);
});

test('a list of typed foods becomes separate foods', async ({ page }) => {
  await page.goto('/');
  await avoid(page);
  const card = kitchenCard(page);
  await card.getByLabel('Another food to avoid').fill('celery, mustard and nuts');
  await card.getByLabel('Another food to avoid').press('Enter');
  for (const name of ['celery', 'mustard', 'Peanuts', 'Tree nuts']) {
    await expect(card.getByRole('button', { name: `Remove ${name}`, exact: true })).toBeVisible();
  }
});
