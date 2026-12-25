import { expect, Page } from '@playwright/test';

export const STORAGE_KEY = 'dishlens.kitchen.v1';

export const kitchenCard = (page: Page) => page.getByRole('region', { name: 'My Kitchen' });
export const recipeCard = (page: Page, title: string | RegExp) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name: title }) });

export async function avoid(page: Page, ...labels: string[]) {
  const card = kitchenCard(page);
  await card.getByRole('button', { name: 'Add food to avoid' }).click();
  for (const label of labels) await card.getByRole('button', { name: label, exact: true }).click();
}

export async function addIngredients(page: Page, text: string) {
  await page.getByLabel('Or type ingredients manually:').fill(text);
  await page.getByRole('button', { name: 'Add ingredients', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your ingredients' })).toBeVisible();
}

export async function makeRecipes(page: Page) {
  await page.getByRole('button', { name: 'Generate Recipes' }).click();
  await expect(page.getByRole('heading', { name: 'Your Recipe Options' })).toBeVisible();
}

export async function saveKitchen(page: Page, kitchen: object) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [STORAGE_KEY, JSON.stringify(kitchen)]);
}

export const ingredient = (page: Page, name: string) =>
  page.getByRole('list', { name: 'Ingredients', exact: true }).getByRole('listitem').filter({ hasText: name });

/** A JPEG with a location inside, as phones make them. Orientation 6 means the phone was held sideways. */
export async function photo(page: Page, width: number, height: number, orientation = 1): Promise<Buffer> {
  const base64 = await page.evaluate(([w, h]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'seagreen';
    context.fillRect(0, 0, w, h);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }, [width, height]);
  const jpeg = Buffer.from(base64, 'base64');

  const exif = Buffer.from(
    '4578696600004d4d002a00000008' + // "Exif", then the start of the data
      '0002' + `011200030000000100${orientation.toString(16).padStart(2, '0')}0000` + // which way is up
      '88250004000000010000002600000000' + // where the location is
      '0001' + '00010002000000024e000000' + '00000000', // the location: north
    'hex',
  );
  const head = Buffer.alloc(4);
  head.writeUInt16BE(0xffe1, 0);
  head.writeUInt16BE(exif.length + 2, 2);
  const at = 4 + jpeg.readUInt16BE(4); // after the first part, which must stay first
  return Buffer.concat([jpeg.subarray(0, at), head, exif, jpeg.subarray(at)]);
}

export async function choosePhoto(page: Page, buffer: Buffer) {
  await page.getByLabel('Take or choose a photo').setInputFiles({ name: 'fridge.jpg', mimeType: 'image/jpeg', buffer });
}
