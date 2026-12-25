import { DetectedItem, Recipe } from '@/types';
import { AvoidMatch, checkRecipe, findAvoidedIn, hasAddedSugar } from './avoid';
import { ServiceError } from './chat';
import { Goal, Kitchen } from './kitchen';
import { generateRecipes } from './llm';

export type MakeResult = { recipes: Recipe[]; hidden: AvoidMatch[] };

const MAX_RECIPES = 3;
const MAX_TRIES = 2;

function sortFor(goal: Goal, recipes: Recipe[]): Recipe[] {
  const byScore = [...recipes].sort((a, b) => b.score.total - a.score.total);
  if (goal === 'more-protein') return byScore.sort((a, b) => (b.protein_g_est ?? 0) - (a.protein_g_est ?? 0));
  if (goal === 'less-sugar') return byScore.sort((a, b) => Number(hasAddedSugar(a)) - Number(hasAddedSugar(b)));
  return byScore;
}

const onePerLabel = (matches: AvoidMatch[]) => [...new Map(matches.map((match) => [match.label, match])).values()];

/** Asks for recipes and returns only those that pass the avoid check. */
export async function makeRecipes(
  items: DetectedItem[],
  kitchen: Kitchen,
  ask: typeof generateRecipes = generateRecipes,
  tools?: string[],
): Promise<MakeResult> {
  // Pass on only the parts that were checked.
  const usable = items
    .filter((item) => findAvoidedIn(item, kitchen).length === 0)
    .map(({ name, confidence, qty_guess }) => ({ name, confidence, ...(qty_guess && { qty_guess }) }));
  if (!usable.length) {
    return { recipes: [], hidden: onePerLabel(items.flatMap((item) => findAvoidedIn(item, kitchen))) };
  }

  let hidden: AvoidMatch[] = [];
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const made = await ask(usable, kitchen, tools);
    if (!made.length) throw new ServiceError('bad-json');

    const safe = made.filter((recipe) => checkRecipe(recipe, kitchen).length === 0);
    hidden = onePerLabel([...hidden, ...made.flatMap((recipe) => checkRecipe(recipe, kitchen))]);
    if (safe.length) return { recipes: sortFor(kitchen.goal, safe).slice(0, MAX_RECIPES), hidden };
  }
  return { recipes: [], hidden };
}
