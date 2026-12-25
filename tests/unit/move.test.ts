import { expect, test } from 'vitest';
import { DEFAULT_KITCHEN, Kitchen } from '@/lib/kitchen';
import { kitchenFrom, newAddress } from '@/lib/move';

const kitchen: Kitchen = { people: 5, avoid: ['peanuts', 'halal'], custom: ['crème #1 & 100% kiwi', '花生'], goal: 'less-sugar' };
const hashOf = (address: string) => new URL(address).hash;

test('settings survive the trip in the part of the link that servers never see', () => {
  const address = newAddress(JSON.stringify(kitchen));
  expect(address.split('#')[0]).toBe('https://fridgegenie.tursinalabs.com/');
  expect(kitchenFrom(hashOf(address))).toEqual(kitchen);
});

test('nothing travels when nothing usable was saved', () => {
  for (const saved of [null, '', 'junk', 'null', '7', '[]']) {
    expect(newAddress(saved)).toBe('https://fridgegenie.tursinalabs.com/');
  }
});

test('ignores links without settings and cleans up strange ones', () => {
  for (const hash of ['', '#', '#other', '#kitchen=', '#kitchen=%', '#kitchen=null', '#kitchen=[]']) {
    expect(kitchenFrom(hash)).toBeNull();
  }
  expect(kitchenFrom(`#kitchen=${encodeURIComponent('{"people":900,"avoid":["peanuts","x"],"custom":[7]}')}`)).toEqual({
    ...DEFAULT_KITCHEN,
    people: 12,
    avoid: ['peanuts'],
  });
});
