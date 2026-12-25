import { DEFAULT_AI_URL } from './aiName';

export type ServiceErrorCode = 'unreachable' | 'bad-status' | 'bad-json' | 'limit';

/** Carries only a fixed code: replies and prompts can contain people's allergies, so they must not reach the logs. */
export class ServiceError extends Error {
  constructor(
    readonly code: ServiceErrorCode,
    readonly status?: number,
  ) {
    super(code);
    this.name = 'ServiceError';
  }
}

export const errorCode = (error: unknown) =>
  error instanceof ServiceError ? [error.code, error.status].filter(Boolean).join(' ') : 'unexpected';

const TIMEOUT_MS = 60_000;
// Free services are often too busy for a moment (status 5xx), and then work again.
const RETRY_AFTER_MS = [500, 1500];

export type Content = string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];

async function request(system: string, user: Content, temperature: number): Promise<Response> {
  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_AI_URL).replace(/\/+$/, '');
  try {
    return await fetch(`${baseUrl}/chat/completions`, {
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
}

export async function chatJson(system: string, user: Content, temperature: number): Promise<unknown> {
  let response = await request(system, user, temperature);
  for (const wait of RETRY_AFTER_MS) {
    if (response.status < 500) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
    response = await request(system, user, temperature);
  }
  if (response.status === 429) throw new ServiceError('limit');
  if (!response.ok) throw new ServiceError('bad-status', response.status);

  try {
    const data = await response.json();
    const content: string = data.choices[0].message.content;
    // Some models write a sentence or a code fence around the JSON.
    return JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
  } catch {
    throw new ServiceError('bad-json');
  }
}
