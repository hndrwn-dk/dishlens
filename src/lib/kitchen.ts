export const AVOID_LABELS = {
  peanuts: 'Peanuts',
  'tree-nuts': 'Tree nuts',
  milk: 'Milk',
  eggs: 'Eggs',
  fish: 'Fish',
  shellfish: 'Shellfish',
  soy: 'Soy',
  wheat: 'Wheat',
  sesame: 'Sesame',
  pork: 'Pork',
  beef: 'Beef',
  alcohol: 'Alcohol',
  halal: 'Halal',
  vegetarian: 'Vegetarian',
} as const;

export type AvoidId = keyof typeof AVOID_LABELS;
export const AVOID_IDS = Object.keys(AVOID_LABELS) as AvoidId[];

const GOALS = ['none', 'less-sugar', 'more-protein'] as const;
export type Goal = (typeof GOALS)[number];

export type Kitchen = {
  people: number;
  avoid: AvoidId[];
  custom: string[]; // foods people typed themselves
  goal: Goal;
};

export const MIN_PEOPLE = 1;
export const MAX_PEOPLE = 12;
export const MAX_CUSTOM = 20;
export const MAX_CUSTOM_LENGTH = 40;

export const DEFAULT_KITCHEN: Kitchen = { people: 2, avoid: [], custom: [], goal: 'none' };

/** Turns saved or received data into valid settings, keeping every part that makes sense. */
export function parseKitchen(value: unknown): Kitchen {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;

  const people =
    typeof raw.people === 'number' && Number.isFinite(raw.people)
      ? Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, Math.round(raw.people)))
      : DEFAULT_KITCHEN.people;

  const avoid = Array.isArray(raw.avoid) ? AVOID_IDS.filter((id) => (raw.avoid as unknown[]).includes(id)) : [];

  const custom: string[] = [];
  for (const entry of Array.isArray(raw.custom) ? raw.custom : []) {
    if (typeof entry !== 'string') continue;
    const food = entry.trim().slice(0, MAX_CUSTOM_LENGTH).trim();
    const known = custom.some((other) => other.toLowerCase() === food.toLowerCase());
    if (food && !known && custom.length < MAX_CUSTOM) custom.push(food);
  }

  const goal = GOALS.find((id) => id === raw.goal) ?? DEFAULT_KITCHEN.goal;

  return { people, avoid, custom, goal };
}
