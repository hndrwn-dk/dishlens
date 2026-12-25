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

/** Ways of eating that people choose to follow. Saved with the foods to avoid, but always shown apart from them. */
export const DIET_IDS: AvoidId[] = ['halal', 'vegetarian'];
export const FOOD_IDS = AVOID_IDS.filter((id) => !DIET_IDS.includes(id));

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
    if (/[\p{L}\p{N}]/u.test(food) && !known && custom.length < MAX_CUSTOM) custom.push(food);
  }

  const goal = GOALS.find((id) => id === raw.goal) ?? DEFAULT_KITCHEN.goal;

  return { people, avoid, custom, goal };
}

// Words people type for a ready-made choice. Those choices know many more names than the typed word alone.
const ALIASES: Record<string, AvoidId[]> = {
  nut: ['peanuts', 'tree-nuts'],
  'all nut': ['peanuts', 'tree-nuts'],
  groundnut: ['peanuts'],
  dairy: ['milk'],
  lactose: ['milk'],
  gluten: ['wheat'],
  soya: ['soy'],
  shrimp: ['shellfish'],
  prawn: ['shellfish'],
  crustacean: ['shellfish'],
  seafood: ['fish', 'shellfish'],
  vegan: ['vegetarian', 'milk', 'eggs'],
};

const singular = (food: string) => food.trim().toLowerCase().replace(/s$/, '');

function readyMade(food: string): AvoidId[] {
  const id = AVOID_IDS.find((known) => singular(AVOID_LABELS[known]) === singular(food));
  return id ? [id] : (ALIASES[singular(food)] ?? []);
}

/** Adds what someone typed: one food or a list, using the ready-made choices where they fit. */
export function addFoods(kitchen: Kitchen, typed: string): Kitchen {
  const avoid = [...kitchen.avoid];
  const custom = [...kitchen.custom];
  for (const part of typed.split(/[,;/&+\n]|\band\b/i)) {
    const food = part.trim().replace(/^no\s+|[\s-]+(free|allergy)$/gi, ''); // "no nuts", "gluten-free"
    const ids = readyMade(food);
    if (ids.length) avoid.push(...ids);
    else custom.push(food);
  }
  return parseKitchen({ ...kitchen, avoid, custom });
}

export function splitAvoid({ avoid, custom }: Kitchen): { diets: string[]; foods: string[] } {
  const labels = (ids: AvoidId[]) => ids.map((id) => AVOID_LABELS[id]);
  return {
    diets: labels(avoid.filter((id) => DIET_IDS.includes(id))),
    foods: [...labels(avoid.filter((id) => !DIET_IDS.includes(id))), ...custom],
  };
}

const MAX_BAR_NAMES = 60; // characters: more would push the page off a small screen

/** One line to check before making recipes. Counts the foods when their names are too long together, and never cuts one. */
export function barSummary(kitchen: Kitchen): string {
  const { diets, foods } = splitAvoid(kitchen);
  const names = foods.join(', ');
  const avoid = names && `Avoid: ${names.length > MAX_BAR_NAMES ? `${foods.length} foods` : names}`;
  return [`For ${kitchen.people}`, ...diets, avoid || (!diets.length && 'No foods to avoid')].filter(Boolean).join(' · ');
}
