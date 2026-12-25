import { afterEach, describe, expect, test, vi } from 'vitest';
import { chatJson } from '@/lib/chat';

const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });
const answerWith = (answer: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(answer));

afterEach(() => vi.unstubAllGlobals());

describe('chatJson', () => {
  test('returns the JSON in the reply, with or without a code fence', async () => {
    answerWith(async () => reply('{"a":1}'));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: 1 });
    answerWith(async () => reply('```json\n{"a":2}\n```'));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: 2 });
  });

  test.each([
    ['unreachable', async () => { throw new TypeError('secret detail'); }],
    ['bad-status', async () => new Response('secret detail', { status: 500 })],
    ['bad-json', async () => reply('secret detail')],
    ['bad-json', async () => Response.json({ choices: [] })],
  ] as [string, () => Promise<Response>][])('fails with %s and never repeats the reply', async (code, answer) => {
    answerWith(answer);
    await expect(chatJson('s', 'u', 0)).rejects.toMatchObject({ code, message: code });
  });
});
