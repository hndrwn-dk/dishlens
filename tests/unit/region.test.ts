import { expect, test } from 'vitest';
import { isBlocked } from '@/lib/region';

test.each(['DE', 'FR', 'IE', 'NO', 'IS', 'LI', 'CH', 'GB', 'RE'])('free Gemini is not offered in %s', (country) => {
  expect(isBlocked(country, 'Google')).toBe(true);
});

test.each(['ID', 'US', 'SG', 'TR', '', null])('free Gemini is offered when the country is %s', (country) => {
  expect(isBlocked(country, 'Google')).toBe(false);
});

test('other services have no such rule', () => expect(isBlocked('DE', 'DeepSeek')).toBe(false));
