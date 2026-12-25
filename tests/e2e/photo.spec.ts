import { expect, test } from '@playwright/test';
import { addIngredients, avoid, choosePhoto, ingredient, kitchenCard, makeRecipes, photo } from './helpers';

const items = '[aria-label="Ingredients"] > li';

test.beforeEach(({ page }) => page.goto('/'));

test('lists the food in a large photo and marks what is unsure', async ({ page }) => {
  await choosePhoto(page, await photo(page, 4000, 3000));
  await expect(page.locator(items)).toHaveCount(4);
  await expect(ingredient(page, 'egg')).toContainText('(6)');
  await expect(ingredient(page, 'tofu')).toContainText('sure?');
  await expect(page.getByText('sure?')).toHaveCount(1);
  await expect(page.getByText('Check the list. Photos can miss things.')).toBeVisible();
});

test('turns a photo from a sideways phone upright', async ({ page }) => {
  await choosePhoto(page, await photo(page, 900, 1200, 6));
  await expect(page.locator(items)).toHaveCount(4);
});

test('an unsure food can be confirmed', async ({ page }) => {
  await choosePhoto(page, await photo(page, 1200, 900));
  await ingredient(page, 'tofu').getByRole('button', { name: 'sure? Confirm tofu' }).click();
  await expect(page.getByText('sure?')).toHaveCount(0);
  await expect(ingredient(page, 'tofu')).toBeVisible();
});

test('an unsure food can be corrected or removed', async ({ page }) => {
  await choosePhoto(page, await photo(page, 1200, 900));
  await page.getByRole('button', { name: 'Edit tofu' }).click();
  await page.getByLabel('Edit tofu').press('Enter');
  await expect(page.getByText('sure?')).toHaveCount(1); // nothing was corrected
  await page.getByRole('button', { name: 'Edit tofu' }).click();
  await page.getByLabel('Edit tofu').fill('feta');
  await page.getByLabel('Edit tofu').press('Enter');
  await expect(ingredient(page, 'feta')).toBeVisible();
  await expect(page.getByText('sure?')).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove feta' }).click();
  await expect(page.locator(items)).toHaveCount(3);
});

test('a corrected food loses the old amount and is listed once', async ({ page }) => {
  await choosePhoto(page, await photo(page, 1200, 900));
  await page.getByRole('button', { name: 'Edit carrot' }).click();
  await page.getByLabel('Edit carrot').fill('butter');
  await page.getByLabel('Edit carrot').press('Enter');
  await expect(ingredient(page, 'butter')).toHaveText(/^butter$/);
  await page.getByRole('button', { name: 'Edit tofu' }).click();
  await page.getByLabel('Edit tofu').fill('Eggs');
  await page.getByLabel('Edit tofu').press('Enter');
  await expect(page.locator(items)).toHaveCount(3);
  await expect(ingredient(page, 'egg')).toContainText('(6)');
});

test('touch devices offer the camera, a laptop only a file', async ({ page }, { project }) => {
  const camera = page.getByLabel('Take a photo');
  if (project.name === 'laptop') return expect(camera).toBeHidden();
  await expect(camera).toHaveAttribute('capture', 'environment');
  await camera.setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await photo(page, 1200, 900) });
  await expect(page.locator(items)).toHaveCount(4);
});

test('more food is added to the list, without repeats', async ({ page }) => {
  await choosePhoto(page, await photo(page, 1200, 900));
  await expect(page.locator(items)).toHaveCount(4);
  await addIngredients(page, 'carrots, rice');
  await expect(ingredient(page, 'rice')).toBeVisible();
  await expect(page.locator(items)).toHaveCount(5);
  await page.getByLabel('Add one more ingredient').fill('Tofu');
  await page.getByRole('button', { name: 'Add one more', exact: true }).click();
  await expect(page.locator(items)).toHaveCount(5);
  await expect(page.getByText('sure?')).toHaveCount(0);
});

test('Clear all starts again', async ({ page }) => {
  await choosePhoto(page, await photo(page, 1200, 900));
  await makeRecipes(page);
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(page.locator(items)).toHaveCount(0);
  await expect(page.getByRole('article')).toHaveCount(0);
  await addIngredients(page, 'rice');
  await expect(page.getByText('Photos can miss things')).toHaveCount(0);
});

test('says so when there is no food in the photo', async ({ page }) => {
  await choosePhoto(page, await photo(page, 800, 800));
  const alert = page.getByRole('alert').filter({ hasText: 'photo' });
  await expect(alert).toHaveText("We couldn't see any food in that photo. Try a closer, brighter one, or type instead.");
});

test('keeps the list when the free limit is reached', async ({ page }) => {
  await addIngredients(page, 'rice');
  await choosePhoto(page, await photo(page, 900, 1200));
  const alert = page.getByRole('alert').filter({ hasText: 'Lots of people are cooking right now.' });
  await expect(alert.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(ingredient(page, 'rice')).toBeVisible();
});

test('says so when the file is not a picture', async ({ page }) => {
  await choosePhoto(page, Buffer.from('hello'));
  const alert = page.getByRole('alert').filter({ hasText: 'picture' });
  await expect(alert).toHaveText("We couldn't open that picture. Try a JPG, or type your ingredients.");
});

test('crosses out photographed food on the avoid list', async ({ page }) => {
  await avoid(page, 'Peanuts');
  await choosePhoto(page, await photo(page, 1200, 900));
  await expect(ingredient(page, 'peanuts').getByRole('deletion')).toHaveText('peanuts');
  await expect(ingredient(page, 'peanuts')).toContainText('not used');
});

test('takes one photo at a time', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/detect', async (route) => {
    await held;
    await route.continue();
  });
  await choosePhoto(page, await photo(page, 1200, 900));
  await expect(page.getByLabel('Choose a photo')).toBeDisabled();
  release();
  await expect(page.locator(items)).toHaveCount(4);
  await expect(page.getByLabel('Choose a photo')).toBeEnabled();
});

test('says where photos and choices go, from both places', async ({ page }) => {
  await expect(
    page.getByText("Your photo goes to Google's AI to find food. Keep faces and papers out. We don't keep it."),
  ).toBeVisible();
  const all = page.getByRole('button', { name: 'How your data is used' });
  await expect(all).toHaveCount(2);
  for (const button of [kitchenCard(page).getByRole('button', { name: 'How your data is used' }), all.last()]) {
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'How your data is used' });
    await expect(dialog).toContainText(
      'Photos, ingredients and My Kitchen choices are sent to Google to find food and make recipes. ' +
        'Google may keep them, use them to improve its products, and have people review them.',
    );
    await expect(dialog).toContainText("We don't send your name and don't keep any of it. Don't include anything private.");
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  }
});
