import { Recipe } from '@/types';
import { scoreRecipe } from './score';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const positive = (value: unknown) => {
  const number = typeof value === 'string' ? parseFloat(value) : value; // "40 g" is 40
  return typeof number === 'number' && Number.isFinite(number) && number > 0 ? Math.round(number) : undefined;
};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Reads an ingredient with every detail given, or null if any part is unreadable. */
function toIngredient(value: unknown): Recipe['ingredients'][number] | null {
  if (typeof value === 'string') return text(value) ? { item: text(value) } : null;
  if (typeof value !== 'object' || value === null) return null;

  const { item: rawItem, name, amount, ...others } = value as Record<string, unknown>;
  const item = text(rawItem) || text(name);
  if (!item) return null;

  const details: string[] = [];
  for (const detail of [amount, ...Object.values(others)]) {
    if (detail === null || detail === undefined || typeof detail === 'boolean') continue;
    if (typeof detail !== 'string' && typeof detail !== 'number') return null;
    if (String(detail).trim()) details.push(String(detail).trim());
  }
  return details.length ? { item, amount: details.join(', ') } : { item };
}

/** Pantry items as text, or null if one is unreadable. */
function toPantry(value: unknown): string[] | null {
  const entries = Array.isArray(value) ? value : [value];
  const items = entries.filter((entry) => entry !== null && entry !== undefined && entry !== '').map(toIngredient);
  if (items.includes(null)) return null;
  return items.map((entry) => [entry!.item, entry!.amount].filter(Boolean).join(', '));
}

/**
 * Turns an AI reply into a recipe we can show, or null.
 * An unreadable ingredient, pantry item or step rejects the whole recipe: dropping it could hide an allergen.
 */
export function toRecipe(value: unknown, servings = 2): Recipe | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;

  const title = text(raw.title);
  const ingredients = list(raw.ingredients).map(toIngredient);
  const steps = list(raw.steps).map(text);
  const pantry = toPantry(raw.pantry_used);
  if (!title || !ingredients.length || !steps.length) return null;
  if (!pantry || ingredients.includes(null) || steps.includes('')) return null;

  const difficulty = (['easy', 'medium', 'hard'] as const).find((level) => level === raw.difficulty) ?? 'medium';
  const recipe = {
    title,
    total_time_min: positive(raw.total_time_min) ?? 30,
    difficulty,
    ingredients: ingredients as Recipe['ingredients'],
    steps,
    calories_est: positive(raw.calories_est),
    protein_g_est: positive(raw.protein_g_est),
    servings: positive(raw.servings) ?? servings,
    pantry_used: pantry,
    score: { ease: 0, time: 0, nutrition: 0, total: 0 },
  };
  return { ...recipe, score: scoreRecipe(recipe) };
}
