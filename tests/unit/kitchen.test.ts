import { describe, expect, test } from 'vitest';
import { DEFAULT_KITCHEN, parseKitchen } from '@/lib/kitchen';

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
