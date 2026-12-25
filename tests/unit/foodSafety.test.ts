import { describe, expect, test } from 'vitest';
import { findAvoided } from '@/lib/avoid';
import { addFoods, AvoidId, DEFAULT_KITCHEN, parseKitchen } from '@/lib/kitchen';
import { toRecipe } from '@/lib/recipe';

const found = (text: string, id: AvoidId) => findAvoided([text], { ...DEFAULT_KITCHEN, avoid: [id] }).length > 0;
const words = (list: string) => list.split(',').map((word) => word.trim());

describe('everyday foods each setting must know', () => {
  test.each<[AvoidId, string]>([
    ['milk', 'halloumi, gouda, brie, Gruyère, pecorino, half-and-half, crème fraîche, kefir, béchamel, camembert, ice cream'],
    ['wheat', 'fettuccine, linguine, tagliatelle, gnocchi, ravioli, lasagne, orzo, spelt, farro, durum, bagel, pizza dough, croutons, dumpling wrappers, barley, rye bread, teriyaki sauce'],
    ['fish', 'basa, swordfish, herring, sole, sea bream, monkfish, eel, mahi-mahi, lox, caesar dressing, milkfish'],
    ['shellfish', 'crabmeat, langoustines, crawfish, cockles, abalone, cuttlefish'],
    ['soy', 'soymilk, shoyu, natto, ponzu, gochujang, doenjang, oyster sauce'],
    ['tree-nuts', 'chestnuts, pignoli, amaretti, baklava, nougat, chopped nuts, pine nuts'],
    ['peanuts', 'peanutbutter, arachis oil, kung pao sauce, chopped nuts, pad thai'],
    ['sesame', "houmous, halvah, za'atar, dukkah"],
    ['eggs', 'brioche, eggnog, tartar sauce, french toast'],
    ['pork', 'gammon, mortadella, guanciale, bratwurst, char siu, lardons, hotdogs'],
    ['halal', 'gammon, soju, lager, amaretto'],
    ['beef', 'sirloin, ribeye, pastrami, filet mignon, bolognese'],
    ['vegetarian', 'sirloin, quail, bison, gammon, crabmeat'],
  ])('%s', (id, list) => {
    expect(words(list).filter((word) => !found(word, id))).toEqual([]);
  });

  test.each<[AvoidId, string]>([
    ['milk', 'coconut milk, almond milk, bean curd, butter beans, butternut squash'],
    ['wheat', 'rice noodles, rice cakes, buckwheat, cornflour, line a cookie sheet, grease a cake pan, rice vermicelli'],
    ['tree-nuts', 'coconut, nutmeg, water chestnuts, chestnut mushrooms'],
    ['peanuts', 'cashew nuts, pine nuts, walnuts, coconut'],
    ['alcohol', 'ginger ale, cider vinegar'],
    ['vegetarian', "kidney beans, goat's cheese, oyster mushrooms, chickpeas"],
    ['eggs', 'eggplant, egg plant'],
  ])('%s leaves these alone', (id, list) => {
    expect(words(list).filter((word) => found(word, id))).toEqual([]);
  });
});

describe('punctuation never turns two foods into a safe one', () => {
  test.each<[string, AvoidId]>([
    ['Whisk the egg, plant-based milk and oil', 'eggs'],
    ['Stir in the rice, milk and cinnamon', 'milk'],
    ['Add the beef, tomatoes and stock', 'beef'],
    ['Add the beef, tomatoes and stock', 'vegetarian'],
    ['Add oysters, mushrooms and garlic', 'shellfish'],
    ['cider, vinegar', 'alcohol'],
    ['rice, flour', 'wheat'],
    ['rice/noodles', 'wheat'],
  ])('%s: %s', (text, id) => expect(found(text, id)).toBe(true));
});

test('plurals of every kind match', () => {
  for (const [text, id] of [['mini quiches', 'eggs'], ['brioches', 'wheat'], ['octopuses', 'shellfish'], ['roes', 'fish']] as const) {
    expect([text, found(text, id)]).toEqual([text, true]);
  }
  for (const [many, one] of [['ceviches', 'ceviche'], ['mousses', 'mousse'], ['bay leaves', 'bay leaf'], ['cookies', 'cookie']]) {
    expect(findAvoided([many], { ...DEFAULT_KITCHEN, custom: [one] })).toHaveLength(1);
    expect(findAvoided([one], { ...DEFAULT_KITCHEN, custom: [many] })).toHaveLength(1);
  }
});

describe('addFoods', () => {
  test.each(['celery, mustard', 'celery and mustard', 'celery/mustard', 'celery; mustard'])('%s is two foods', (typed) => {
    expect(addFoods(DEFAULT_KITCHEN, typed).custom).toEqual(['celery', 'mustard']);
  });

  test.each<[string, AvoidId[]]>([
    ['nuts', ['peanuts', 'tree-nuts']],
    ['Dairy', ['milk']],
    ['lactose', ['milk']],
    ['gluten', ['wheat']],
    ['prawns', ['shellfish']],
    ['seafood', ['fish', 'shellfish']],
    ['vegan', ['milk', 'eggs', 'vegetarian']],
    ['peanut', ['peanuts']],
    ['gluten-free', ['wheat']],
    ['no nuts', ['peanuts', 'tree-nuts']],
    ['egg allergy', ['eggs']],
  ])('%s turns on the ready-made choices', (typed, avoid) => {
    expect(addFoods(DEFAULT_KITCHEN, typed)).toEqual({ ...DEFAULT_KITCHEN, avoid });
  });

  test('keeps only the food from "no celery"', () => {
    expect(addFoods(DEFAULT_KITCHEN, 'no celery').custom).toEqual(['celery']);
  });

  test('ignores entries without a letter or digit', () => {
    expect(addFoods(DEFAULT_KITCHEN, '!!, -')).toEqual(DEFAULT_KITCHEN);
    expect(parseKitchen({ custom: ['!!'] }).custom).toEqual([]);
  });
});

describe('toRecipe hides nothing', () => {
  const good = { title: 'Soup', ingredients: [{ item: 'leek' }], steps: ['Simmer.'] };

  test('reads pantry items in any usual form', () => {
    expect(toRecipe({ ...good, pantry_used: [{ item: 'peanut oil' }, 'salt'] })?.pantry_used).toEqual(['peanut oil', 'salt']);
    expect(toRecipe({ ...good, pantry_used: 'peanut oil, salt' })?.pantry_used).toEqual(['peanut oil, salt']);
    expect(toRecipe({ ...good, pantry_used: [{ mystery: ['x'] }] })).toBeNull();
  });

  test('keeps extra ingredient details, and rejects ones it cannot read', () => {
    expect(toRecipe({ ...good, ingredients: [{ item: 'topping', amount: '1 cup', note: 'crushed peanuts' }] })?.ingredients).toEqual([
      { item: 'topping', amount: '1 cup, crushed peanuts' },
    ]);
    expect(toRecipe({ ...good, ingredients: [{ item: 'sauce', amount: { note: 'satay' } }] })).toBeNull();
  });

  test('uses the household size when servings are missing, and reads numbers given as text', () => {
    expect(toRecipe(good, 5)?.servings).toBe(5);
    expect(toRecipe({ ...good, servings: '4', protein_g_est: '40 g' }, 5)).toMatchObject({ servings: 4, protein_g_est: 40 });
  });
});
