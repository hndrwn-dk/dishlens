import { NextResponse } from 'next/server';
import { errorCode } from './chat';

/** The reply when a request fails: 429 when the AI service's limit is reached, otherwise 502. */
export function failure(error: unknown, message: string): NextResponse {
  const code = errorCode(error);
  console.error(`${message}:`, code);
  return NextResponse.json({ error: message }, { status: code === 'limit' ? 429 : 502 });
}
