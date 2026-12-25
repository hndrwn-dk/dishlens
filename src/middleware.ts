import { NextRequest, NextResponse } from 'next/server';
import { isBlocked } from '@/lib/region';

export const config = { matcher: ['/', '/api/:path*'] };

export function middleware(request: NextRequest) {
  if (!isBlocked(request.headers.get('x-vercel-ip-country'), process.env.AI_NAME!)) return NextResponse.next();

  return request.nextUrl.pathname === '/'
    ? NextResponse.rewrite(new URL('/not-available', request.url))
    : // 451: unavailable for legal reasons
      NextResponse.json({ error: 'Not available in this country' }, { status: 451 });
}
