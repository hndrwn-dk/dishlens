import { expect, Locator, Page, test } from '@playwright/test';
import { addIngredients, avoid, kitchenCard, makeRecipes, recipeCard, saveKitchen } from './helpers';

/** Width and height, from the start of a PNG. */
const pngSize = (png: Buffer) => `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;

test('can be added to the home screen with its name and icons', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ name: 'FridgeGenie', short_name: 'FridgeGenie', start_url: '/' });
  expect(manifest.icons.map(({ purpose }: { purpose: string }) => purpose)).toContain('maskable');
  for (const { src, sizes } of manifest.icons) {
    const response = await request.get(src);
    expect(response.status()).toBe(200);
    expect(pngSize(await response.body())).toBe(sizes);
  }
});

test('the tab and iPhones get the icon', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(1);
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect(pngSize(await (await request.get(apple!)).body())).toBe('180x180');
});

test('pages are cream', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(251, 245, 236)');
});

async function openSwap(page: Page) {
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Swap rice' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

test('windows sit at the bottom on phones and in the middle elsewhere', async ({ page }, { project }) => {
  await openSwap(page);
  const gap = () =>
    page.getByRole('dialog').evaluate((dialog) => Math.round(innerHeight - dialog.getBoundingClientRect().bottom));
  if (project.name === 'phone') await expect.poll(gap).toBe(0);
  else await expect.poll(gap).toBeGreaterThan(100);
});

test('another swap can be opened while the last window is closing', async ({ page }) => {
  await openSwap(page);
  await page.keyboard.press('Escape');
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Swap chicken breast' }).dispatchEvent('click');
  await expect(page.getByLabel('Select ingredient to swap:')).toHaveValue('chicken breast');
  await page.waitForTimeout(600); // longer than the first window takes to close
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('windows only fade when the device asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSwap(page);
  const moving = await page.getByRole('dialog').evaluate((dialog) => getComputedStyle(dialog).transitionProperty);
  expect(moving).not.toContain('transform');
  expect(moving).toContain('opacity');
});

const EVERYTHING = {
  people: 4,
  avoid: ['peanuts', 'tree-nuts', 'milk', 'eggs', 'fish', 'shellfish', 'soy', 'wheat', 'sesame', 'halal'],
  custom: ['celery', 'mustard', 'w'.repeat(40)],
  goal: 'less-sugar',
};

test('the start screen goes from food to kitchen to recipes', async ({ page }) => {
  await saveKitchen(page, { people: 4, avoid: ['peanuts'], custom: [], goal: 'none' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Make recipes' })).toHaveCount(0);
  await addIngredients(page, 'rice');
  const top = async (locator: Locator) => (await locator.evaluate((element) => element.getBoundingClientRect().top + scrollY));
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const order = [
    page.getByLabel('Choose a photo'),
    page.getByLabel('Or type your ingredients'),
    page.getByRole('heading', { name: 'Your ingredients' }),
    page.getByRole('heading', { name: 'My Kitchen' }),
    page.getByRole('button', { name: 'Make recipes' }),
  ];
  const tops = [];
  for (const part of order) tops.push(await top(part));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test('foods to avoid are in view next to the button, wherever the page is', async ({ page }) => {
  await saveKitchen(page, { people: 4, avoid: ['peanuts'], custom: [], goal: 'none' });
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
  await page.goto('/');
  await addIngredients(page, 'rice');
  for (const place of ['top', 'bottom']) {
    await page.evaluate((to) => scrollTo(0, to === 'top' ? 0 : document.body.scrollHeight), place);
    await expect(page.getByRole('button', { name: 'Make recipes' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('For 4 · Avoid: Peanuts')).toBeInViewport({ ratio: 1 });
  }
});

test('the closed kitchen card names every food in full', async ({ page }) => {
  await saveKitchen(page, EVERYTHING);
  await page.goto('/');
  const list = kitchenCard(page).getByRole('list', { name: 'Foods you avoid' });
  await expect(list.getByRole('listitem')).toHaveCount(EVERYTHING.avoid.length - 1 + EVERYTHING.custom.length);
  await expect(kitchenCard(page).getByText('Cooking for 4 · Halal · Less sugar')).toBeVisible();
  const cut = await list.getByRole('listitem').evaluateAll((all) => all.filter((one) => one.scrollWidth > one.clientWidth).length);
  expect(cut).toBe(0);
});

/** Moves through the page by keyboard and lists the controls that a bar covers while they have focus. */
async function coveredControls(page: Page) {
  const covered: string[] = [];
  for (const key of [...Array(45).fill('Tab'), ...Array(45).fill('Shift+Tab')]) {
    await page.keyboard.press(key);
    const name = await page.evaluate(() => {
      const element = document.activeElement!;
      if (element === document.body || element.closest('.bar')) return null;
      const { left, top, width, height } = (element.closest('label') ?? element).getBoundingClientRect();
      const above = document.elementFromPoint(left + width / 2, top + height / 2)?.closest('.bar');
      return above ? element.getAttribute('aria-label') || element.textContent || element.id : null;
    });
    if (name !== null) covered.push(name);
  }
  return covered;
}

test('the bars never cover the control that has focus', async ({ page }) => {
  await saveKitchen(page, EVERYTHING);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 600 });
  await page.goto('/');
  await addIngredients(page, 'rice, carrot');
  await kitchenCard(page).getByRole('button', { name: 'Edit' }).click();
  expect(await coveredControls(page)).toEqual([]);
});

test('a failed recipe request is shown without filling a small screen', async ({ page }) => {
  await page.route('**/api/recipes', (route) => route.fulfill({ status: 429, json: {} }));
  await saveKitchen(page, EVERYTHING);
  await page.setViewportSize({ width: Math.min(page.viewportSize()!.width, 375), height: 600 });
  await page.goto('/');
  await addIngredients(page, 'rice, carrot');
  await kitchenCard(page).getByRole('button', { name: 'Edit' }).click();
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole('button', { name: 'Make recipes' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport({ ratio: 1 });
  expect(await coveredControls(page)).toEqual([]);
});

test('the label warning is in view while cooking a long step', async ({ page }) => {
  await page.route('**/api/recipes', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    for (const recipe of body.recipes) recipe.steps[0] = `${'Stir the rice slowly and keep the heat low. '.repeat(6)}Cook 10 min.`;
    await route.fulfill({ response, json: body });
  });
  await page.setViewportSize({ width: 360, height: 640 });
  await saveKitchen(page, { people: 4, avoid: ['peanuts'], custom: [], goal: 'none' });
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Chicken Rice').getByRole('button', { name: 'Cook this' }).click();
  await expect(page.getByText('Check labels')).toBeInViewport({ ratio: 1 });
});

test('windows close from where they are, also in browsers without the overlay property', async ({ page }) => {
  await openSwap(page);
  await page.waitForTimeout(500);
  await page.addStyleTag({ content: '.sheet { transition: transform 0.35s, opacity 0.2s, display 0.35s allow-discrete !important; }' });
  const jump = await page.getByRole('dialog').evaluate(async (dialog: HTMLDialogElement) => {
    // Where the middle of the window would be without its own closing movement.
    const middle = () => {
      const { top, bottom } = dialog.getBoundingClientRect();
      return (top + bottom) / 2 - new DOMMatrix(getComputedStyle(dialog).transform).m42;
    };
    const start = middle();
    dialog.close();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return Math.abs(middle() - start);
  });
  expect(jump).toBeLessThan(5);
});

test('a recipe card names every ingredient, each with its own swap', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'feast');
  await makeRecipes(page);
  const card = recipeCard(page, 'Sunday Feast');
  for (const item of ['beef', 'potato', 'carrot', 'onion', 'garlic', 'walnuts in a very long and careful description']) {
    await expect(card.getByRole('listitem').filter({ hasText: item })).toContainText('200 g');
    await expect(card.getByRole('button', { name: `Swap ${item}`, exact: true })).toBeVisible();
  }
});

test('the page moves to new recipes, for eyes and for screen readers', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  const heading = page.getByRole('heading', { name: 'Dinner ideas' });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(recipeCard(page, 'Chicken Rice').getByRole('heading')).toBeInViewport();
});

test('the page moves to the reason when every recipe is hidden', async ({ page }) => {
  await page.goto('/');
  await avoid(page, 'Peanuts');
  await addIngredients(page, 'onlypeanut');
  await page.getByRole('button', { name: 'Make recipes' }).click();
  const reason = page.getByText('Every recipe contained something you avoid (Peanuts).');
  await expect(reason).toBeFocused();
  await expect(reason).toBeInViewport({ ratio: 1 });
});

test('cooking ends with Finish and goes back to the recipes', async ({ page }) => {
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Cook this' }).click();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const next = page.getByRole('button', { name: 'Next step' });
  await expect(next).toBeInViewport({ ratio: 1 });
  expect(await next.evaluate((button) => innerHeight - button.getBoundingClientRect().bottom)).toBeLessThan(24);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByRole('heading', { name: 'Step 2 of 3' })).toBeInViewport();
  await page.getByRole('button', { name: 'Next step' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: 'Dinner ideas' })).toBeInViewport();
});

test("says Time's up when a timer ends, only on that step", async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await addIngredients(page, 'rice');
  await makeRecipes(page);
  await recipeCard(page, 'Tofu Stir-fry').getByRole('button', { name: 'Cook this' }).click();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByRole('timer')).toContainText('10:00');
  await page.clock.runFor(4 * 60_000);
  await expect(page.getByRole('timer')).toContainText('6:00');
  await page.getByRole('button', { name: 'Pause timer' }).click();
  await page.clock.runFor(60_000);
  await expect(page.getByRole('timer')).toContainText('6:00');
  await page.getByRole('button', { name: 'Start timer' }).click();
  await page.clock.fastForward(6 * 60_000 + 1000); // as if the phone slept
  await expect(page.getByText("Time's up")).toBeVisible();
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByText("Time's up")).toHaveCount(0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('timer')).toContainText('10:00');
});
