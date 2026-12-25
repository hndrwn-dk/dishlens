import { DetectedItem, Recipe } from '@/types';
import { chatJson, ServiceError } from './chat';
import { AVOID_LABELS, AvoidId, Goal, Kitchen } from './kitchen';
import { toRecipe } from './recipe';

const RECIPE_SHAPE = `Recipe = { "title": string, "total_time_min": number, "difficulty": "easy"|"medium"|"hard",
"ingredients": [{ "item": string, "amount": string }], "steps": string[], "calories_est": number,
"protein_g_est": number, "servings": number, "pantry_used": string[] }. Write everything in English.`;

const DIETS: Partial<Record<AvoidId, string>> = {
  halal: 'pork, lard, gelatin and alcohol (halal cooking)',
  vegetarian: 'all meat, poultry, fish and shellfish, including stocks and sauces (vegetarian cooking)',
};

const GOAL_TEXT: Record<Goal, string> = {
  none: 'none',
  'less-sugar': 'no added sugar, honey or syrup',
  'more-protein': 'protein-rich',
};

function kitchenPrompt(kitchen: Kitchen): string {
  const avoid = [...kitchen.avoid.map((id) => DIETS[id] ?? AVOID_LABELS[id].toLowerCase()), ...kitchen.custom];
  return `Servings: exactly ${kitchen.people}
Never use these foods, or anything made from them: ${avoid.length ? JSON.stringify(avoid) : 'no limits'}
Goal: ${GOAL_TEXT[kitchen.goal]}`;
}

export async function generateRecipes(items: DetectedItem[], kitchen: Kitchen, tools?: string[]): Promise<Recipe[]> {
  const reply = await chatJson(
    `You are a practical home cook. Create 3 recipes using ONLY the provided ingredients plus at most 3 pantry items (salt, pepper, oil).
Prioritize: minimal steps, one-pan options, realistic techniques. No fancy appliances unless provided in "tools".
Return JSON only: { "recipes": Recipe[] } with short steps (max 8).
${RECIPE_SHAPE}

Each recipe must:
- fit 20–35 minutes (MVP),
- clearly list ingredients with approximate amounts for the requested servings,
- never contain a food the user avoids,
- include per-serving calories/protein ESTIMATES (rough).`,
    `Ingredients (canonical): ${JSON.stringify(items)}
${kitchenPrompt(kitchen)}
Tools: ${tools?.length ? tools.join(', ') : 'stovetop, oven'}`,
    0.7,
  );
  const recipes = (reply as { recipes?: unknown } | null)?.recipes;
  return (Array.isArray(recipes) ? recipes : [])
    .map((recipe) => toRecipe(recipe, kitchen.people))
    .filter((recipe) => recipe !== null);
}

export async function swapIngredient(
  recipe: Recipe,
  swapOut: string,
  swapIn: string,
  kitchen: Kitchen,
): Promise<Recipe> {
  const reply = await chatJson(
    `You are rewriting a given recipe by swapping one ingredient with another while preserving flavor and steps with minimal changes.
Return valid Recipe JSON only.
${RECIPE_SHAPE}`,
    `Original: ${JSON.stringify(recipe)}
Swap out: ${swapOut}; Swap in: ${swapIn}.
Adjust amounts, steps, and time if needed.
${kitchenPrompt({ ...kitchen, people: recipe.servings })}`,
    0.7,
  );
  const swapped = toRecipe((reply as { recipe?: unknown } | null)?.recipe ?? reply, recipe.servings);
  if (!swapped) throw new ServiceError('bad-json');
  return swapped;
}
