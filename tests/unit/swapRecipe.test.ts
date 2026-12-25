import { describe, expect, test, vi } from 'vitest';
import { ServiceError } from '@/lib/chat';
import { DEFAULT_KITCHEN, Kitchen } from '@/lib/kitchen';
import { toRecipe } from '@/lib/recipe';
import { swapRecipe } from '@/lib/swapRecipe';

const recipe = (item: string) => toRecipe({ title: 'Bowl', ingredients: [{ item }], steps: ['Cook.'] })!;
const noPeanuts: Kitchen = { ...DEFAULT_KITCHEN, avoid: ['peanuts'] };

describe('swapRecipe', () => {
  test('refuses a listed food without asking', async () => {
    const ask = vi.fn(async () => recipe('rice'));
    expect(await swapRecipe(recipe('rice'), 'rice', 'peanuts', noPeanuts, ask)).toEqual({
      ok: false,
      avoided: [{ label: 'Peanuts', word: 'peanut' }],
    });
    expect(ask).not.toHaveBeenCalled();
  });

  test('refuses a reply that sneaks in a listed food', async () => {
    const result = await swapRecipe(recipe('rice'), 'rice', 'noodles', noPeanuts, async () => recipe('satay noodles'));
    expect(result).toEqual({ ok: false, avoided: [{ label: 'Peanuts', word: 'satay' }] });
  });

  test('returns a good swap', async () => {
    const result = await swapRecipe(recipe('rice'), 'rice', 'noodles', noPeanuts, async () => recipe('noodles'));
    expect(result).toEqual({ ok: true, recipe: recipe('noodles') });
  });

  test('passes a failure on instead of returning the old recipe', async () => {
    const ask = async () => { throw new ServiceError('unreachable'); };
    await expect(swapRecipe(recipe('rice'), 'rice', 'noodles', noPeanuts, ask)).rejects.toMatchObject({ code: 'unreachable' });
  });
});
