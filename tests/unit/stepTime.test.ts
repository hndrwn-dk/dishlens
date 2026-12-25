import { expect, test } from 'vitest';
import { secondsIn } from '@/lib/stepTime';

test.each([
  ['Bake for 12 min.', 720],
  ['Simmer 5-7 minutes', 420],
  ['Rest 1 minute', 60],
  ['Roast for 2 hours', 7200],
  ['Roast 1 hour 30 min', 5400],
  ['Roast 1 hour and 30 minutes', 5400],
  ['Bake 1.5 hours', 5400],
  ['Marinate 1 hour, then fry 10 min', 3600],
  ['Add 4 minced garlic cloves', 0],
  ['Chop 2 mint leaves', 0],
  ['Add 3 handfuls of rice', 0],
  ['Bake 1 1/2 hours', 0], // better no timer than a wrong one
  ['Serve warm.', 0],
])('%s is %i seconds', (step, seconds) => {
  expect(secondsIn(step)).toBe(seconds);
});
