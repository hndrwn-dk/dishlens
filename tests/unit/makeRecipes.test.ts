import { describe, expect, test, vi } from 'vitest';
import { ServiceError } from '@/lib/chat';
import { DEFAULT_KITCHEN, Kitchen } from '@/lib/kitchen';
import { makeRecipes } from '@/lib/makeRecipes';
import { toRecipe } from '@/lib/recipe';
import { DetectedItem, Recipe } from '@/types';

const food = (name: string): DetectedItem => ({ name, confidence: 1 });
const recipe = (title: string, item: string, protein?: number): Recipe =>
  toRecipe({ title, ingredients: [{ item }], steps: ['Cook.'], total_time_min: 20, protein_g_est: protein })!;

const peanut = recipe('Noodles', 'peanut butter', 30);
const rice = recipe('Rice', 'rice', 20);
const beans = recipe('Beans', 'beans', 40);
const kale = recipe('Kale', 'kale');
const noPeanuts: Kitchen = { ...DEFAULT_KITCHEN, avoid: ['peanuts'] };
const titles = (recipes: Recipe[]) => recipes.map(({ title }) => title);

describe('makeRecipes', () => {
  test('never sends avoided ingredients to the recipe maker', async () => {
    const ask = vi.fn(async () => [rice]);
    await makeRecipes([food('peanuts'), food('rice')], noPeanuts, ask);
    expect(ask).toHaveBeenCalledWith([food('rice')], noPeanuts, undefined);
  });

  test('hides an unsafe recipe and says why', async () => {
    const ask = vi.fn(async () => [peanut, rice, beans]);
    const result = await makeRecipes([food('rice')], noPeanuts, ask);
    expect(titles(result.recipes).sort()).toEqual(['Beans', 'Rice']);
    expect(result.hidden).toEqual([{ label: 'Peanuts', word: 'peanut' }]);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  test('asks once more when every recipe is unsafe', async () => {
    const ask = vi.fn(async () => [rice]).mockResolvedValueOnce([peanut]);
    const result = await makeRecipes([food('rice')], noPeanuts, ask);
    expect(titles(result.recipes)).toEqual(['Rice']);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  test('gives up after two unsafe replies', async () => {
    const ask = vi.fn(async () => [peanut, peanut]);
    const result = await makeRecipes([food('rice')], noPeanuts, ask);
    expect(result).toEqual({ recipes: [], hidden: [{ label: 'Peanuts', word: 'peanut' }] });
    expect(ask).toHaveBeenCalledTimes(2);
  });

  test('checks amounts too, and sends nothing that was not checked', async () => {
    const ask = vi.fn(async () => []);
    const items = [
      { name: 'butter', confidence: 1, qty_guess: '1 jar, peanut' },
      { name: 'rice', confidence: 1, qty_guess: '1 cup', form: 'with peanut' },
    ];
    await makeRecipes(items, noPeanuts, ask).catch(() => {});
    expect(ask).toHaveBeenCalledWith([{ name: 'rice', confidence: 1, qty_guess: '1 cup' }], noPeanuts, undefined);
  });

  test('does not ask when every ingredient is avoided', async () => {
    const ask = vi.fn(async () => [rice]);
    const result = await makeRecipes([food('peanuts')], noPeanuts, ask);
    expect(result.recipes).toEqual([]);
    expect(result.hidden).toHaveLength(1);
    expect(ask).not.toHaveBeenCalled();
  });

  test('more protein lists the highest estimate first and unknown last', async () => {
    const result = await makeRecipes([food('rice')], { ...DEFAULT_KITCHEN, goal: 'more-protein' }, async () => [kale, rice, beans]);
    expect(titles(result.recipes)).toEqual(['Beans', 'Rice', 'Kale']);
  });

  test('less sugar lists sweetened recipes last', async () => {
    const glazed = recipe('Glazed', 'honey', 90);
    const result = await makeRecipes([food('rice')], { ...DEFAULT_KITCHEN, goal: 'less-sugar' }, async () => [glazed, kale]);
    expect(titles(result.recipes)).toEqual(['Kale', 'Glazed']);
  });

  test('without a goal the best score comes first, three at most', async () => {
    const result = await makeRecipes([food('rice')], DEFAULT_KITCHEN, async () => [kale, rice, beans, peanut]);
    expect(titles(result.recipes)).toEqual(['Beans', 'Noodles', 'Rice']);
  });

  test('reports a reply with no usable recipes as a failure', async () => {
    await expect(makeRecipes([food('rice')], DEFAULT_KITCHEN, async () => [])).rejects.toEqual(new ServiceError('bad-json'));
  });
});
