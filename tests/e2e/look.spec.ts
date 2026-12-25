import { expect, test } from '@playwright/test';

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
