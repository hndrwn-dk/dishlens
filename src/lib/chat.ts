export type ServiceErrorCode = 'unreachable' | 'bad-status' | 'bad-json';

/** Carries only a fixed code: replies and prompts can contain people's allergies, so they must not reach the logs. */
export class ServiceError extends Error {
  constructor(readonly code: ServiceErrorCode) {
    super(code);
    this.name = 'ServiceError';
  }
}

export const errorCode = (error: unknown) => (error instanceof ServiceError ? error.code : 'unexpected');

const TIMEOUT_MS = 60_000;

export async function chatJson(system: string, user: string, temperature: number): Promise<unknown> {
  const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4',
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
  if (!response.ok) throw new ServiceError('bad-status');

  try {
    const data = await response.json();
    const content: string = data.choices[0].message.content;
    return JSON.parse(content.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''));
  } catch {
    throw new ServiceError('bad-json');
  }
}
