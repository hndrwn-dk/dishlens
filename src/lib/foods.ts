import { DetectedItem } from '@/types';
import { sameFood } from './avoid';
import { ServiceError } from './chat';

const MAX_TEXT = 200;
const MAX_FOODS = 40;
const UNSURE_BELOW = 0.7;
// What an AI service may write instead of leaving the list empty.
const NOT_FOOD = /^(none|nothing|unknown|empty|n\/?a|(no|empty|unknown|unidentified) (food|item|fridge|shelf)s?\b.*)$/i;

export const isUnsure = ({ confidence }: DetectedItem) => confidence < UNSURE_BELOW;

/** Adds foods to a list, keeping each food once: the first one stays, with the higher confidence and any missing amount. */
export function mergeFoods(current: DetectedItem[], added: DetectedItem[]): DetectedItem[] {
  const merged = [...current];
  for (const food of added) {
    const at = merged.findIndex(({ name }) => sameFood(name, food.name));
    if (at < 0) merged.push(food);
    else {
      const { qty_guess = food.qty_guess, ...known } = merged[at];
      merged[at] = { ...known, confidence: Math.max(known.confidence, food.confidence), ...(qty_guess && { qty_guess }) };
    }
  }
  return merged;
}

/** Text that is too long is left out, never cut: the missing part could name a food someone avoids. */
function toText(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const text = String(value).trim();
  return text && text.length <= MAX_TEXT ? text : undefined;
}

/** Turns the AI service's reply into a list of foods. Anything that does not look like one is left out. */
export function toFoods(reply: unknown): DetectedItem[] {
  const items = (reply as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) throw new ServiceError('bad-json');

  const foods = items.flatMap((item): DetectedItem[] => {
    const name = toText(item?.name);
    if (!name || !/\p{L}/u.test(name) || NOT_FOOD.test(name)) return [];
    const { confidence } = item;
    const trusted = typeof confidence === 'number' && confidence >= 0 && confidence <= 1;
    const qty_guess = toText(item.qty_guess);
    return [{ name, confidence: trusted ? confidence : 0, ...(qty_guess && { qty_guess }) }];
  });
  return mergeFoods([], foods).slice(0, MAX_FOODS);
}
