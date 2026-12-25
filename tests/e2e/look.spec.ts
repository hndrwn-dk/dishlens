import { expect, Page, test } from '@playwright/test';
import { addIngredients, makeRecipes, recipeCard } from './helpers';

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
