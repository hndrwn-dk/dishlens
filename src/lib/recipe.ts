import { Recipe } from '@/types';
import { scoreRecipe } from './score';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const positive = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function toIngredient(value: unknown): Recipe['ingredients'][number] | null {
  if (typeof value === 'string') return text(value) ? { item: text(value) } : null;
  const raw = (value ?? {}) as Record<string, unknown>;
  const item = text(raw.item) || text(raw.name);
  if (!item) return null;
  const amount = typeof raw.amount === 'number' ? String(raw.amount) : text(raw.amount);
  return amount ? { item, amount } : { item };
}

/**
 * Turns an AI reply into a recipe we can show, or null.
 * An unreadable ingredient or step rejects the whole recipe: dropping it could hide an allergen.
 */
export function toRecipe(value: unknown): Recipe | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;

  const title = text(raw.title);
  const ingredients = list(raw.ingredients).map(toIngredient);
  const steps = list(raw.steps).map(text);
  if (!title || !ingredients.length || !steps.length) return null;
  if (ingredients.includes(null) || steps.includes('')) return null;

  const difficulty = (['easy', 'medium', 'hard'] as const).find((level) => level === raw.difficulty) ?? 'medium';
  const recipe = {
    title,
    total_time_min: positive(raw.total_time_min) ?? 30,
    difficulty,
    ingredients: ingredients as Recipe['ingredients'],
    steps,
    calories_est: positive(raw.calories_est),
    protein_g_est: positive(raw.protein_g_est),
    servings: positive(raw.servings) ?? 2,
    pantry_used: list(raw.pantry_used).map(text).filter(Boolean),
    score: { ease: 0, time: 0, nutrition: 0, total: 0 },
  };
  return { ...recipe, score: scoreRecipe(recipe) };
}
