import { describe, expect, test } from 'vitest';
import { checkRecipe, describeMatches, findAvoided, hasAddedSugar } from '@/lib/avoid';
import { AvoidId, DEFAULT_KITCHEN, Kitchen } from '@/lib/kitchen';
import { Recipe } from '@/types';

const avoiding = (...avoid: AvoidId[]): Kitchen => ({ ...DEFAULT_KITCHEN, avoid });
const typed = (...custom: string[]): Kitchen => ({ ...DEFAULT_KITCHEN, custom });

const recipe = (changes: Partial<Recipe> = {}): Recipe => ({
  title: 'Lentil bowl',
  total_time_min: 20,
  difficulty: 'easy',
  ingredients: [{ item: 'lentils' }],
  steps: ['Simmer until soft.'],
  servings: 2,
  pantry_used: ['salt'],
  score: { ease: 0, time: 0, nutrition: 0, total: 0 },
  ...changes,
});

describe('findAvoided', () => {
  test.each<[string, AvoidId, boolean]>([
    ['Satay sauce', 'peanuts', true],
    ['PEANUTS', 'peanuts', true],
    ['groundnut oil', 'peanuts', true],
    ['peanut butter', 'peanuts', true],
    ['coconut', 'tree-nuts', false],
    ['nutmeg', 'tree-nuts', false],
    ['mixed nuts', 'tree-nuts', true],
    ['almond milk', 'tree-nuts', true],
    ['water chestnuts', 'tree-nuts', false],
    ['roast eggplant', 'eggs', false],
    ['2 eggs', 'eggs', true],
    ['coconut milk', 'milk', false],
    ['coconut milk and butter', 'milk', true],
    ['peanut butter', 'milk', false],
    ['rice noodles', 'wheat', false],
    ['soy sauce', 'wheat', true],
    ['oyster mushrooms', 'shellfish', false],
    ['prawns', 'shellfish', true],
    ['anchovies', 'fish', true],
    ['radishes', 'fish', false],
    ['ham', 'halal', true],
    ['shaoxing wine', 'halal', true],
    ['graham', 'halal', false],
    ['chicken stock', 'vegetarian', true],
    ['fish sauce', 'vegetarian', true],
    ['oyster mushrooms', 'vegetarian', false],
    ['chickpeas', 'vegetarian', false],
    ['sate ayam', 'peanuts', true],
    ['Gado-gado', 'peanuts', true],
    ['cheesecake', 'milk', true],
    ['hamburger', 'beef', true],
    ['sourdough', 'wheat', true],
    ['bean curd', 'soy', true],
  ])('%s against %s: %s', (text, id, expected) => {
    expect(findAvoided([text], avoiding(id)).length > 0).toBe(expected);
  });

  test('says which setting matched and why, once per setting', () => {
    expect(findAvoided(['satay', 'groundnuts', 'bacon', 'wine'], avoiding('peanuts', 'halal'))).toEqual([
      { label: 'Peanuts', word: 'groundnut' },
      { label: 'Halal', word: 'bacon' },
    ]);
  });

  test('matches typed foods whatever the capitals, accents, plurals or spaces', () => {
    expect(findAvoided(['jalapeno'], typed('Jalapeños'))).toEqual([{ label: 'Jalapeños', word: 'Jalapeños' }]);
    expect(findAvoided(['Mushrooms'], typed(' mushroom '))).toHaveLength(1);
    expect(findAvoided(['chopped tomatoes'], typed('Tomato'))).toHaveLength(1);
    expect(findAvoided(['cookies'], typed('cookie'))).toHaveLength(1);
    expect(findAvoided(['chilies'], typed('chili'))).toHaveLength(1);
  });

  test('typed foods are matched by name only', () => {
    expect(findAvoided(['shrimp'], typed('prawn'))).toEqual([]);
  });

  test('a typed food with no letters matches nothing', () => {
    expect(findAvoided(['rice'], typed('!!'))).toEqual([]);
  });

  test('does not join words from separate texts', () => {
    expect(findAvoided(['sea', 'bass'], avoiding('fish'))).toEqual([]);
  });
});

describe('checkRecipe', () => {
  test.each([
    ['title', { title: 'Peanut noodles' }],
    ['ingredients', { ingredients: [{ item: 'peanuts', amount: '1 cup' }] }],
    ['amounts', { ingredients: [{ item: 'sauce', amount: '2 tbsp satay' }] }],
    ['pantry', { pantry_used: ['peanut oil'] }],
    ['steps', { steps: ['Scatter peanuts on top.'] }],
  ])('looks at the %s', (_place, changes) => {
    expect(checkRecipe(recipe(changes), avoiding('peanuts'))).toHaveLength(1);
  });

  test('finds nothing when nothing is avoided', () => {
    expect(checkRecipe(recipe({ title: 'Peanut noodles' }), DEFAULT_KITCHEN)).toEqual([]);
  });
});

describe('hasAddedSugar', () => {
  test('knows sweeteners from sugar snap peas', () => {
    expect(hasAddedSugar(recipe({ ingredients: [{ item: 'honey' }] }))).toBe(true);
    expect(hasAddedSugar(recipe({ ingredients: [{ item: 'sugar snap peas' }] }))).toBe(false);
  });
});

test('explains a food to avoid and a diet differently', () => {
  const says = (...labels: string[]) => describeMatches(labels.map((label) => ({ label, word: 'x' })));
  expect(says('Peanuts', 'Milk', 'Peanuts')).toBe('something you avoid (Peanuts, Milk)');
  expect(says('Halal')).toBe("food that doesn't fit your Halal diet");
  expect(says('Halal', 'Vegetarian')).toBe("food that doesn't fit your Halal or Vegetarian diet");
  expect(says('Halal', 'celery')).toBe("something you avoid (celery) and food that doesn't fit your Halal diet");
});
