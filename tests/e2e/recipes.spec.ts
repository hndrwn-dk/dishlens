import { expect, Page, test } from '@playwright/test';
import { addIngredients, makeRecipes, recipeCard, saveKitchen } from './helpers';

const NOTE = 'AI-made recipe. Check labels.';
const kitchen = (changes: object) => ({ people: 2, avoid: [], custom: [], goal: 'none', ...changes });

test('the browser tab shows the app name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('FridgeGenie');
});

async function openRecipes(page: Page, settings: object) {
  await saveKitchen(page, kitchen(settings));
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
}

async function swap(page: Page, title: string, from: string, to: string) {
  await recipeCard(page, title).getByRole('button', { name: `Swap ${from}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Swap ingredient' });
  await expect(dialog.getByLabel('Select ingredient to swap:')).toHaveValue(from);
  await dialog.getByLabel('Replace with:').fill(to);
  await dialog.getByRole('button', { name: 'Swap', exact: true }).click();
  return dialog;
}

test('cards show servings and protein', async ({ page }) => {
  await openRecipes(page, { people: 5 });
  await expect(page.getByRole('article').getByText('5 servings')).toHaveCount(3);
  await expect(recipeCard(page, 'Chicken Rice').getByText('35 g protein')).toBeVisible();
});

test('a swap changes the recipe on the card', async ({ page }) => {
  await openRecipes(page, {});
  const dialog = await swap(page, 'Chicken Rice', 'rice', 'quinoa');
  await expect(recipeCard(page, 'Chicken Rice with quinoa')).toBeVisible();
  await expect(dialog).toBeHidden();
});

test('a swap to a listed food is refused by name', async ({ page }) => {
  await openRecipes(page, { avoid: ['peanuts'] });
  const dialog = await swap(page, 'Chicken Rice', 'rice', 'satay noodles');
  await expect(dialog.getByRole('alert')).toHaveText('That would add something you avoid (Peanuts). Try another ingredient.');
  await expect(recipeCard(page, /^Chicken Rice$/)).toHaveCount(1);
});

test('a failed swap says so and keeps the recipe', async ({ page }) => {
  await openRecipes(page, {});
  const dialog = await swap(page, 'Chicken Rice', 'rice', 'outage');
  await expect(dialog.getByRole('alert')).toContainText("We couldn't swap that just now.");
  await expect(dialog.getByRole('button', { name: 'Try again' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(recipeCard(page, /^Chicken Rice$/)).toBeVisible();
});

test('the label note shows wherever a recipe does, once something is avoided', async ({ page }) => {
  await openRecipes(page, { custom: ['celery'] });
  await expect(recipeCard(page, 'Chicken Rice').getByText(NOTE)).toBeVisible();
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Cook Now' }).click();
  await expect(page.getByText(NOTE)).toBeVisible();
});

test('no label note when nothing is avoided', async ({ page }) => {
  await openRecipes(page, {});
  await expect(page.getByText(NOTE)).toHaveCount(0);
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Cook Now' }).click();
  await expect(page.getByRole('heading', { name: 'Current Step' })).toBeVisible();
  await expect(page.getByText(NOTE)).toHaveCount(0);
});

test('headings stay readable on a device in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: "What's in your fridge?" })).toHaveCSS('color', 'rgb(46, 33, 26)');
});

test('the photo button works from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose a photo').focus();
  await expect(page.getByLabel('Choose a photo')).toBeFocused();
});

/** Lists everything on screen that is too small, unnamed, or wider than the screen. */
async function problems(page: Page) {
  // Phones zoom out to fit a page that is too wide, so compare with the real screen, not the window.
  return page.evaluate(async (screenWidth) => {
    // Measure once windows have stopped moving. Waiting marks turn forever, so leave those out.
    const moving = document.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(moving.map(({ finished }) => finished));
    const found: string[] = [];
    const seen = (element: Element) => element.getClientRects().length > 0;
    for (const button of [...document.querySelectorAll('button')].filter(seen)) {
      const { width, height } = button.getBoundingClientRect();
      const name = button.getAttribute('aria-label') || button.textContent?.trim();
      if (!name) found.push('button without a name');
      if (width < 44 || height < 44) found.push(`small button: ${name} ${width}x${height}`);
    }
    for (const input of [...document.querySelectorAll('input:not([type=radio]):not([type=file]), select')].filter(seen)) {
      const size = parseFloat(getComputedStyle(input).fontSize);
      if (size < 16) found.push(`small text: ${input.getAttribute('placeholder')} ${size}`);
    }
    if (document.documentElement.scrollWidth > screenWidth) found.push('page scrolls sideways');
    return found;
  }, page.viewportSize()!.width);
}

test('every screen is easy to tap and fits', async ({ page }) => {
  await openRecipes(page, { avoid: ['peanuts', 'halal', 'vegetarian'], custom: ['w'.repeat(40)] });
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('button', { name: 'Add food to avoid' }).click();
  expect(await problems(page)).toEqual([]);

  const card = recipeCard(page, 'Lentil Bowl');
  await card.getByRole('button', { name: 'Swap lentils' }).click();
  expect(await problems(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await card.getByRole('button', { name: 'Cook Now' }).click();
  await page.getByRole('button', { name: 'Next Step' }).click();
  await expect(page.getByRole('button', { name: 'Pause timer' })).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test('Escape closes the swap window and returns to its button', async ({ page }) => {
  await openRecipes(page, {});
  const button = recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Swap rice' });
  await button.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button).toBeFocused();
});

test('the cooking screen opens at the current step', async ({ page }) => {
  await openRecipes(page, {});
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Cook Now' }).click();
  await expect(page.getByText('Step 1 of 3')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Current Step' })).toBeInViewport();
});

test('going back from cooking returns to the recipes', async ({ page }) => {
  await openRecipes(page, {});
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Cook Now' }).click();
  await page.getByRole('button', { name: 'Back to Recipes' }).click();
  await expect(recipeCard(page, 'Chicken Rice')).toBeVisible();
});
