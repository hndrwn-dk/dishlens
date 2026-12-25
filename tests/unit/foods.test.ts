import { afterEach, describe, expect, test, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/detect/route';
import { isUnsure, mergeFoods, toFoods } from '@/lib/foods';
import { detectIngredients, normalizeIngredients } from '@/lib/vision';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const names = (items: { name: string }[]) => items.map(({ name }) => name);

function aiSays(reply: unknown) {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
    Response.json({ choices: [{ message: { content: JSON.stringify(reply) } }] }),
  );
  vi.stubGlobal('fetch', fetch);
  return () => JSON.parse(fetch.mock.calls[0][1].body as string);
}
afterEach(() => vi.unstubAllGlobals());

describe('toFoods', () => {
  test('cleans names and amounts', () => {
    const [egg, rice] = toFoods({
      items: [{ name: '  egg ', qty_guess: 6, confidence: 0.9 }, { name: 'rice', qty_guess: {}, confidence: 1 }],
    });
    expect(egg).toEqual({ name: 'egg', qty_guess: '6', confidence: 0.9 });
    expect(rice).toEqual({ name: 'rice', confidence: 1 });
  });

  test('never shortens a name, which could hide a food someone avoids', () => {
    const name = 'chocolate hazelnut spread with roasted peanuts';
    expect(names(toFoods({ items: [{ name }, { name: `${'x'.repeat(200)} peanuts` }] }))).toEqual([name]);
  });

  test.each(['no food visible', 'None', 'unknown', 'unidentified item', 'empty shelf', 'N/A'])('"%s" is not a food', (name) => {
    expect(toFoods({ items: [{ name, confidence: 1 }] })).toEqual([]);
  });

  test('ignores anything that is not a food name', () => {
    expect(toFoods({ items: [null, 'egg', {}, { name: 5 }, { name: ' ' }, { name: '123' }, { name: 'jamón' }] })).toHaveLength(1);
  });

  test('keeps at most 40 different foods', () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ name: `food ${i}`, confidence: 1 }));
    expect(toFoods({ items })).toHaveLength(40);
  });

  test.each([undefined, null, '0.9', 95, -1])('does not trust a confidence of %s', (confidence) => {
    const [food] = toFoods({ items: [{ name: 'egg', confidence }] });
    expect(food.confidence).toBe(0);
    expect(isUnsure(food)).toBe(true);
  });

  test('is sure from 0.7', () => {
    expect(toFoods({ items: [{ name: 'a', confidence: 0.69 }, { name: 'b', confidence: 0.7 }] }).map(isUnsure)).toEqual([true, false]);
  });

  test('an empty list is fine, a missing one is not', () => {
    expect(toFoods({ items: [] })).toEqual([]);
    for (const reply of [{}, null, []]) expect(() => toFoods(reply)).toThrow('bad-json');
  });
});

describe('mergeFoods', () => {
  const food = (name: string, confidence = 1) => ({ name, confidence });

  test('adds new foods after the old ones and lists each once', () => {
    const merged = mergeFoods([food('egg', 0.4), food('rice')], [food('Eggs', 0.9), food('tofu'), food('Tofu')]);
    expect(names(merged)).toEqual(['egg', 'rice', 'tofu']);
    expect(merged[0].confidence).toBe(0.9);
  });

  test('takes an amount when there was none', () => {
    expect(mergeFoods([food('egg')], [{ ...food('eggs'), qty_guess: '6' }])).toEqual([{ ...food('egg'), qty_guess: '6' }]);
  });

  test('keeps different foods apart', () => {
    expect(mergeFoods([food('milk')], [food('oat milk'), food('milk chocolate')])).toHaveLength(3);
  });
});

test('sends the photo to the AI service and lists what it saw', async () => {
  const sent = aiSays({ items: [{ name: 'egg', confidence: 0.9 }, { name: 'eggs', confidence: 0.5 }] });
  expect(names(await detectIngredients(JPEG))).toEqual(['egg']);
  expect(sent().messages[1].content).toContainEqual({
    type: 'image_url',
    image_url: { url: `data:image/jpeg;base64,${JPEG.toString('base64')}` },
  });
});

test('typed foods are always sure', async () => {
  aiSays({ items: [{ name: 'rice', confidence: 0.1 }] });
  expect(await normalizeIngredients('rice')).toEqual([{ name: 'rice', confidence: 1 }]);
});

describe('POST /api/detect', () => {
  const send = (field: string, value: Blob | string) => {
    const body = new FormData();
    body.append(field, value);
    return POST(new NextRequest('http://localhost/api/detect', { method: 'POST', body }));
  };

  test('answers with an empty list when there is no food', async () => {
    aiSays({ items: [] });
    const response = await send('image', new Blob([JPEG]));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [] });
  });

  test.each([
    ['a file that is not a JPEG', 'image', new Blob(['hello'])],
    ['a photo over 4 MB', 'image', new Blob([JPEG, new Uint8Array(4 * 1024 * 1024)])],
    ['text instead of a photo', 'image', 'hello'],
    ['nothing', 'text', ' '],
  ])('refuses %s without asking the AI service', async (_, field, value) => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect((await send(field, value)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('refuses a request that is not a form', async () => {
    const request = new NextRequest('http://localhost/api/detect', { method: 'POST', body: '{}' });
    expect((await POST(request)).status).toBe(400);
  });

  test('passes on that the limit is reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => new Response('', { status: 429 }));
    expect((await send('image', new Blob([JPEG]))).status).toBe(429);
  });
});
