import { afterEach, describe, expect, test, vi } from 'vitest';
import { chatJson, errorCode } from '@/lib/chat';

const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });
const answerWith = (answer: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(answer));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** What was sent to the AI service. */
async function sent(user: Parameters<typeof chatJson>[1] = 'u') {
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => reply('{}'));
  vi.stubGlobal('fetch', fetch);
  await chatJson('s', user, 0);
  const [url, init] = fetch.mock.calls[0];
  return { url, headers: init.headers as Record<string, string>, body: JSON.parse(init.body as string) };
}

describe('chatJson', () => {
  test('returns the JSON in the reply, with or without a code fence', async () => {
    answerWith(async () => reply('{"a":1}'));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: 1 });
    answerWith(async () => reply('```json\n{"a":2}\n```'));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: 2 });
    answerWith(async () => reply('Here you go:\n```JSON\n{"a":{"b":3}}\n```\nEnjoy!'));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: { b: 3 } });
  });

  test('tries again when the service is busy for a moment', async () => {
    let calls = 0;
    answerWith(async () => (++calls < 3 ? new Response('', { status: 503 }) : reply('{"a":1}')));
    expect(await chatJson('s', 'u', 0)).toEqual({ a: 1 });
    expect(calls).toBe(3);
  });

  test.each([429, 400, 401])('does not try again after status %s', async (status) => {
    let calls = 0;
    answerWith(async () => (calls++, new Response('', { status })));
    await expect(chatJson('s', 'u', 0)).rejects.toThrow();
    expect(calls).toBe(1);
  });

  test('says which status it was, for the logs', async () => {
    answerWith(async () => new Response('secret detail', { status: 401 }));
    expect(errorCode(await chatJson('s', 'u', 0).catch((error) => error))).toBe('bad-status 401');
  });

  test('uses Gemini unless told otherwise', async () => {
    vi.stubEnv('AI_BASE_URL', '');
    vi.stubEnv('AI_MODEL', '');
    const { url, body } = await sent();
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    expect(body.model).toBe('gemini-3.5-flash-lite');
  });

  test('switches service with three settings', async () => {
    vi.stubEnv('AI_BASE_URL', 'https://api.deepseek.com/v1/');
    vi.stubEnv('AI_MODEL', 'deepseek-flash');
    vi.stubEnv('AI_API_KEY', 'k');
    const { url, headers, body } = await sent();
    expect(url).toBe('https://api.deepseek.com/v1/chat/completions');
    expect(headers.Authorization).toBe('Bearer k');
    expect(body.model).toBe('deepseek-flash');
  });

  test('sends pictures as they are', async () => {
    const parts = [
      { type: 'text' as const, text: 'look' },
      { type: 'image_url' as const, image_url: { url: 'data:image/jpeg;base64,AA==' } },
    ];
    expect((await sent(parts)).body.messages[1].content).toEqual(parts);
  });

  test.each([
    ['limit', async () => new Response('secret detail', { status: 429 })],
    ['unreachable', async () => { throw new TypeError('secret detail'); }],
    ['bad-status', async () => new Response('secret detail', { status: 500 })],
    ['bad-json', async () => reply('secret detail')],
    ['bad-json', async () => Response.json({ choices: [] })],
  ] as [string, () => Promise<Response>][])('fails with %s and never repeats the reply', async (code, answer) => {
    answerWith(answer);
    await expect(chatJson('s', 'u', 0)).rejects.toMatchObject({ code, message: code });
  });
});
