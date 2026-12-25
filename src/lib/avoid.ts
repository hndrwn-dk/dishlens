import { Recipe } from '@/types';
import { ADDED_SUGAR, AVOID_RULES, AvoidRule } from './avoidWords';
import { AVOID_LABELS, Kitchen } from './kitchen';

export type AvoidMatch = { label: string; word: string };

// Not a letter or digit, so it can never be part of a word: keeps separate texts apart.
const BREAK = ' | ';

/** Gives singular and plural the same form. The result is only for comparing, not for reading. */
function stem(word: string): string {
  let base = word;
  if (/(ch|sh|ss|x|o)es$/.test(base)) base = base.slice(0, -2);
  else if (/[^su]s$/.test(base)) base = base.slice(0, -1);
  return base.length > 2 ? base.replace(/(ie|y)$/, 'i') : base;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stem)
    .join(' ');
}

const combine = (texts: string[]) => ` ${texts.map(normalize).join(BREAK)} `;

function findWord(text: string, { words, safe }: AvoidRule): string | undefined {
  const rest = safe.reduce((left, phrase) => left.replaceAll(` ${normalize(phrase)} `, BREAK), text);
  return words.find((word) => {
    const wanted = normalize(word);
    return wanted !== '' && rest.includes(` ${wanted} `);
  });
}

/** Finds foods the kitchen avoids: at most one match per setting. */
export function findAvoided(texts: string[], kitchen: Kitchen): AvoidMatch[] {
  const text = combine(texts);
  const matches: AvoidMatch[] = [];

  for (const id of kitchen.avoid) {
    for (const rule of AVOID_RULES[id]) {
      const word = findWord(text, rule);
      if (word) {
        matches.push({ label: AVOID_LABELS[id], word });
        break;
      }
    }
  }
  for (const food of kitchen.custom) {
    if (findWord(text, { words: [food], safe: [] })) matches.push({ label: food, word: food });
  }
  return matches;
}

function recipeTexts(recipe: Recipe): string[] {
  return [
    recipe.title,
    ...recipe.ingredients.flatMap(({ item, amount }) => [item, amount ?? '']),
    ...recipe.pantry_used,
    ...recipe.steps,
  ];
}

export const checkRecipe = (recipe: Recipe, kitchen: Kitchen) => findAvoided(recipeTexts(recipe), kitchen);

export const hasAddedSugar = (recipe: Recipe) => findWord(combine(recipeTexts(recipe)), ADDED_SUGAR) !== undefined;
