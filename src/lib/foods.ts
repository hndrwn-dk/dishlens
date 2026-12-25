import { DetectedItem } from '@/types';
import { sameFood } from './avoid';
import { ServiceError } from './chat';

const MAX_NAME = 40;
const MAX_FOODS = 40;
const UNSURE_BELOW = 0.7;

export const isUnsure = ({ confidence }: DetectedItem) => confidence < UNSURE_BELOW;

/** Adds foods to a list, keeping each food once: the first one stays, with the higher confidence. */
export function mergeFoods(current: DetectedItem[], added: DetectedItem[]): DetectedItem[] {
  const merged = [...current];
  for (const food of added) {
    const at = merged.findIndex(({ name }) => sameFood(name, food.name));
    if (at < 0) merged.push(food);
    else merged[at] = { ...merged[at], confidence: Math.max(merged[at].confidence, food.confidence) };
  }
  return merged;
}

function toText(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  return String(value).trim().slice(0, MAX_NAME).trim() || undefined;
}

/** Turns the AI service's reply into a list of foods. Anything that does not look like one is left out. */
export function toFoods(reply: unknown): DetectedItem[] {
  const items = (reply as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) throw new ServiceError('bad-json');

  const foods = items.flatMap((item): DetectedItem[] => {
    const name = toText(item?.name);
    if (!name || !/\p{L}/u.test(name)) return [];
    const { confidence } = item;
    const trusted = typeof confidence === 'number' && confidence >= 0 && confidence <= 1;
    const qty_guess = toText(item.qty_guess);
    const form = toText(item.form);
    return [{ name, confidence: trusted ? confidence : 0, ...(qty_guess && { qty_guess }), ...(form && { form }) }];
  });
  return mergeFoods([], foods).slice(0, MAX_FOODS);
}
