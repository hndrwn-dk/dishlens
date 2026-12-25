import { Recipe } from '@/types';
import { AvoidMatch, checkRecipe, findAvoided } from './avoid';
import { Kitchen } from './kitchen';
import { swapIngredient } from './llm';

export type SwapResult = { ok: true; recipe: Recipe } | { ok: false; avoided: AvoidMatch[] };

export async function swapRecipe(
  recipe: Recipe,
  swapOut: string,
  swapIn: string,
  kitchen: Kitchen,
  ask: typeof swapIngredient = swapIngredient,
): Promise<SwapResult> {
  const refused = findAvoided([swapIn], kitchen);
  if (refused.length) return { ok: false, avoided: refused };

  const swapped = await ask(recipe, swapOut, swapIn, kitchen);
  const avoided = checkRecipe(swapped, kitchen);
  return avoided.length ? { ok: false, avoided } : { ok: true, recipe: swapped };
}
