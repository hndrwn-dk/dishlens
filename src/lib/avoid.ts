import { DetectedItem, Recipe } from '@/types';
import { ADDED_SUGAR, AVOID_RULES, AvoidRule } from './avoidWords';
import { AVOID_LABELS, DIET_IDS, Kitchen } from './kitchen';

export type AvoidMatch = { label: string; word: string };

/** Says what is wrong, to use after "contains": people avoid peanuts, but they follow a diet. */
export function describeMatches(matches: AvoidMatch[]): string {
  const labels = [...new Set(matches.map(({ label }) => label))];
  const diets = DIET_IDS.map((id): string => AVOID_LABELS[id]).filter((label) => labels.includes(label));
  const foods = labels.filter((label) => !diets.includes(label));
  return [
    foods.length && `something you avoid (${foods.join(', ')})`,
    diets.length && `food that doesn't fit your ${diets.join(' or ')} diet`,
  ]
    .filter(Boolean)
    .join(' and ');
}

// Texts become lists of words. PAUSE marks punctuation inside a text, END the place where another text starts.
const PAUSE = ',';
const END = '|';

/** The singular forms a word could have. English plurals are irregular, so keep every candidate. */
const singulars = new Map<string, string[]>();
function forms(word: string): string[] {
  let known = singulars.get(word);
  if (!known) {
    known = [word];
    if (word.length > 3 && /[^su]s$/.test(word)) {
      known.push(word.slice(0, -1));
      if (word.endsWith('es')) known.push(word.slice(0, -2));
      if (word.endsWith('ies')) known.push(`${word.slice(0, -3)}y`);
      if (word.endsWith('ves')) known.push(`${word.slice(0, -3)}f`, `${word.slice(0, -3)}fe`);
    }
    if (singulars.size > 5000) singulars.clear();
    singulars.set(word, known);
  }
  return known;
}

const sameWord = (a: string, b: string) => a === b || forms(a).some((form) => forms(b).includes(form));

function toWords(text: string): string[] {
  const plain = text.toLowerCase().normalize('NFKD').replace(/\p{M}|['’ʼ`]/gu, '').replace(/\s-\s/g, PAUSE);
  // Hyphens join words, all other punctuation separates them.
  return (plain.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s\-\u2010\u2011]+/gu) ?? []).map((part) =>
    /[\p{L}\p{N}]/u.test(part) ? part : PAUSE,
  );
}

/** The same food, ignoring capitals, accents, punctuation and plurals. */
export function sameFood(a: string, b: string): boolean {
  const [first, second] = [a, b].map((name) => toWords(name).filter((word) => word !== PAUSE));
  return first.length === second.length && first.every((word, i) => sameWord(word, second[i]));
}

const joinTexts = (texts: string[]) => texts.flatMap((text) => [...toWords(text), END]);

function indexOfPhrase(text: string[], phrase: string[]): number {
  if (!phrase.length) return -1;
  return text.findIndex((_, start) => phrase.every((word, i) => start + i < text.length && sameWord(text[start + i], word)));
}

function findWord(text: string[], { words, safe }: AvoidRule): string | undefined {
  // Safe phrases must be unbroken: "coconut milk" is safe, "rice, milk" is not.
  let rest = text;
  for (const entry of safe) {
    const phrase = toWords(entry);
    for (let at = indexOfPhrase(rest, phrase); at >= 0; at = indexOfPhrase(rest, phrase)) {
      rest = [...rest.slice(0, at), END, ...rest.slice(at + phrase.length)];
    }
  }
  // Avoided foods count even across punctuation.
  rest = rest.filter((word) => word !== PAUSE);
  return words.find((word) => indexOfPhrase(rest, toWords(word).filter((part) => part !== PAUSE)) >= 0);
}

/** Finds foods the kitchen avoids: at most one match per setting. */
export function findAvoided(texts: string[], kitchen: Kitchen): AvoidMatch[] {
  const text = joinTexts(texts);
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

/** Checks everything we know about an ingredient, not only its name. */
export const findAvoidedIn = ({ name, qty_guess }: DetectedItem, kitchen: Kitchen) => findAvoided([name, qty_guess ?? ''], kitchen);

function recipeTexts(recipe: Recipe): string[] {
  return [
    recipe.title,
    ...recipe.ingredients.flatMap(({ item, amount }) => [item, amount ?? '']),
    ...recipe.pantry_used,
    ...recipe.steps,
  ];
}

export const checkRecipe = (recipe: Recipe, kitchen: Kitchen) => findAvoided(recipeTexts(recipe), kitchen);

export const hasAddedSugar = (recipe: Recipe) => findWord(joinTexts(recipeTexts(recipe)), ADDED_SUGAR) !== undefined;
