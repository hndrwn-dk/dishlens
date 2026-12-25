import { describe, expect, test } from 'vitest';
import { AVOID_IDS, barSummary, DEFAULT_KITCHEN, parseKitchen } from '@/lib/kitchen';

describe('parseKitchen', () => {
  test('falls back to defaults for anything that is not settings', () => {
    for (const junk of [undefined, null, 'junk', 7, []]) {
      expect(parseKitchen(junk)).toEqual(DEFAULT_KITCHEN);
    }
  });

  test('keeps the household between 1 and 12 whole people', () => {
    expect(parseKitchen({ people: 99 }).people).toBe(12);
    expect(parseKitchen({ people: 0 }).people).toBe(1);
    expect(parseKitchen({ people: 4.4 }).people).toBe(4);
    expect(parseKitchen({ people: NaN }).people).toBe(2);
  });

  test('keeps the valid parts of damaged settings', () => {
    expect(parseKitchen({ people: 'x', avoid: ['peanuts', 'nope', 'peanuts', 3] })).toEqual({
      ...DEFAULT_KITCHEN,
      avoid: ['peanuts'],
    });
    expect(parseKitchen({ avoid: 'peanuts', custom: {} })).toEqual(DEFAULT_KITCHEN);
  });

  test('cleans typed foods', () => {
    expect(parseKitchen({ custom: ['  Celery ', 'celery', '', 5] }).custom).toEqual(['Celery']);
    expect(parseKitchen({ custom: ['x'.repeat(60)] }).custom[0]).toHaveLength(40);
    expect(parseKitchen({ custom: Array.from({ length: 30 }, (_, i) => `food ${i}`) }).custom).toHaveLength(20);
  });

  test('ignores an unknown goal', () => {
    expect(parseKitchen({ goal: 'keto' }).goal).toBe('none');
    expect(parseKitchen({ goal: 'less-sugar' }).goal).toBe('less-sugar');
  });
});

describe('barSummary', () => {
  const says = (changes: object) => barSummary(parseKitchen({ ...DEFAULT_KITCHEN, ...changes }));

  test('names the household and the foods to avoid', () => {
    expect(says({ people: 4, avoid: ['peanuts'] })).toBe('For 4 · Avoid: Peanuts');
    expect(says({ avoid: ['milk'], custom: ['celery'] })).toBe('For 2 · Avoid: Milk, celery');
  });

  test('says so when nothing is set', () => {
    expect(says({ people: 1 })).toBe('For 1 · No foods to avoid');
  });

  test('Halal and Vegetarian are ways of eating, not foods to avoid', () => {
    expect(says({ avoid: ['halal'] })).toBe('For 2 · Halal');
    expect(says({ avoid: ['halal', 'milk'], custom: ['celery'] })).toBe('For 2 · Halal · Avoid: Milk, celery');
  });

  test('counts the foods when naming them all would fill the screen', () => {
    expect(says({ avoid: AVOID_IDS, custom: ['celery', 'mustard'] })).toBe('For 2 · Halal · Vegetarian · Avoid: 14 foods');
    expect(says({ custom: ['w'.repeat(40)] })).toBe(`For 2 · Avoid: ${'w'.repeat(40)}`);
  });
});
