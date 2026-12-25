import { describe, expect, test } from 'vitest';
import { toRecipe } from '@/lib/recipe';

const good = { title: 'Soup', ingredients: [{ item: 'leek', amount: '1' }], steps: ['Simmer.'] };

describe('toRecipe', () => {
  test.each([
    ['null', null],
    ['an empty object', {}],
    ['no title', { ...good, title: ' ' }],
    ['no steps', { ...good, steps: [] }],
    ['no ingredients', { ...good, ingredients: undefined }],
  ])('rejects %s', (_name, value) => {
    expect(toRecipe(value)).toBeNull();
  });

  test('fills in what the reply left out', () => {
    const recipe = toRecipe(good)!;
    expect(recipe).toMatchObject({ ...good, difficulty: 'medium', servings: 2, pantry_used: [] });
    expect(Number.isFinite(recipe.total_time_min)).toBe(true);
    expect(Number.isFinite(recipe.score.total)).toBe(true);
    expect(recipe.protein_g_est).toBeUndefined();
  });

  test('accepts ingredients given as plain text, and never drops one silently', () => {
    expect(toRecipe({ ...good, ingredients: ['peanuts', { name: 'leek' }] })?.ingredients).toEqual([
      { item: 'peanuts' },
      { item: 'leek' },
    ]);
    expect(toRecipe({ ...good, ingredients: [{ item: 'leek' }, { mystery: 1 }] })).toBeNull();
  });
});
