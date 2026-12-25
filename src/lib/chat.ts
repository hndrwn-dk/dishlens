import { DEFAULT_AI_URL } from './aiName';

export type ServiceErrorCode = 'unreachable' | 'bad-status' | 'bad-json' | 'limit';

/** Carries only a fixed code: replies and prompts can contain people's allergies, so they must not reach the logs. */
export class ServiceError extends Error {
  constructor(readonly code: ServiceErrorCode) {
    super(code);
    this.name = 'ServiceError';
  }
}

export const errorCode = (error: unknown) => (error instanceof ServiceError ? error.code : 'unexpected');

const TIMEOUT_MS = 60_000;

export type Content = string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];

export async function chatJson(system: string, user: Content, temperature: number): Promise<unknown> {
  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_AI_URL).replace(/\/+$/, '');
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gemini-3.5-flash-lite',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ServiceError('unreachable');
  }
  if (!response.ok) throw new ServiceError(response.status === 429 ? 'limit' : 'bad-status');

  try {
    const data = await response.json();
    const content: string = data.choices[0].message.content;
    // Some models write a sentence or a code fence around the JSON.
    return JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
  } catch {
    throw new ServiceError('bad-json');
  }
}
