import { expect, test } from 'vitest';
import { aiName } from '@/lib/aiName';

test.each([
  [undefined, 'Google'],
  ['', 'Google'],
  ['https://generativelanguage.googleapis.com/v1beta/openai', 'Google'],
  ['https://api.deepseek.com/v1', 'DeepSeek'],
  ['https://deepseek.com.example.org/v1', 'an outside AI service'],
  ['http://127.0.0.1:4100/v1', 'an outside AI service'],
  ['not a url', 'an outside AI service'],
])('%s is %s', (address, name) => expect(aiName(address)).toBe(name));
