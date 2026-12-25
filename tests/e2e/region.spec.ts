import { expect, test } from '@playwright/test';
import { addIngredients } from './helpers';

// Vercel adds this header to every request, and replaces one that a visitor sends.
const from = (country: string) => ({ extraHTTPHeaders: { 'x-vercel-ip-country': country } });

test.describe('in Germany', () => {
  test.use(from('DE'));

  test('says the app is not available and offers nothing to send', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Not available in your country yet' })).toBeVisible();
    await expect(page.locator('input, button')).toHaveCount(0);
  });

  for (const path of ['detect', 'recipes', 'swap']) {
    test(`${path} refuses before anything is sent on`, async ({ request }) => {
      expect((await request.post(`/api/${path}`, { data: {} })).status()).toBe(451);
    });
  }
});

test.describe('in Indonesia', () => {
  test.use(from('ID'));

  test('everything works', async ({ page }) => {
    await page.goto('/');
    await addIngredients(page, 'rice');
  });
});
