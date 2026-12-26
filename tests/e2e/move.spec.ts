import { expect, Page, test } from '@playwright/test';
import { kitchenCard, STORAGE_KEY } from './helpers';

const OLD = 'https://dishlens-one.vercel.app';
const NEW = 'https://fridgegenie.tursinalabs.com';
const CAME_ALONG = 'Your My Kitchen settings came with you. Please check them.';
const PEANUTS = { people: 5, avoid: ['peanuts', 'halal'], custom: ['celery'], goal: 'none' };

/** Both addresses show the app under test, so nothing here reaches the real ones. Returns every address asked for. */
async function serveBoth(page: Page, baseURL: string) {
  const asked: string[] = [];
  await page.route(/^https:\/\/(dishlens-one\.vercel\.app|fridgegenie\.tursinalabs\.com)\//, async (route) => {
    asked.push(route.request().url());
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: baseURL + pathname + search }) });
  });
  return asked;
}

/** Saves settings at one address, once, before the app there can read them. */
async function savedAt(page: Page, address: string, kitchen: object) {
  await page.addInitScript(
    ([origin, key, value]) => {
      if (location.origin === origin && !localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    [address, STORAGE_KEY, JSON.stringify(kitchen)],
  );
}

const savedNow = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY);

test('the old address sends people to the new one with their settings', async ({ page, baseURL }) => {
  const asked = await serveBoth(page, baseURL!);
  await savedAt(page, OLD, PEANUTS);
  await page.goto(`${OLD}/`);
  await expect(page.getByText(CAME_ALONG)).toBeInViewport();
  expect(page.url()).toBe(`${NEW}/`); // the settings are gone from the address bar
  await expect(kitchenCard(page).getByText('Cooking for 5 · Halal')).toBeVisible();
  await expect(kitchenCard(page).getByRole('list', { name: 'Foods you avoid' }).getByRole('listitem')).toHaveText(['Peanuts', 'celery']);
  expect(await savedNow(page)).toEqual(PEANUTS);
  expect(asked.filter((url) => /peanuts|kitchen=/.test(url))).toEqual([]);

  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByText(CAME_ALONG)).toHaveCount(0);
  await page.reload();
  await expect(kitchenCard(page).getByText('Cooking for 5 · Halal')).toBeVisible();
  await expect(page.getByText(CAME_ALONG)).toHaveCount(0);
});

test('settings already saved at the new address stay', async ({ page, baseURL }) => {
  await serveBoth(page, baseURL!);
  const mine = { people: 3, avoid: ['milk'], custom: [], goal: 'none' };
  await savedAt(page, NEW, mine);
  await savedAt(page, OLD, { people: 9, avoid: [], custom: [], goal: 'none' });
  await page.goto(`${OLD}/`);
  await expect(kitchenCard(page).getByText('Cooking for 3')).toBeVisible();
  expect(page.url()).toBe(`${NEW}/`);
  expect(await savedNow(page)).toEqual(mine);
  await expect(page.getByText(CAME_ALONG)).toHaveCount(0);
});

test('people without settings are moved too', async ({ page, baseURL }) => {
  await serveBoth(page, baseURL!);
  await page.goto(`${OLD}/`);
  await page.waitForURL(`${NEW}/`);
  await expect(kitchenCard(page)).toBeVisible();
  await expect(page.getByText(CAME_ALONG)).toHaveCount(0);
});

test('other addresses, such as previews, stay where they are', async ({ page, baseURL }) => {
  await page.goto('/');
  await expect(kitchenCard(page)).toBeVisible();
  expect(page.url()).toBe(`${baseURL}/`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', NEW);
});
