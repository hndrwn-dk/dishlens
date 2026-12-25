import { NextRequest, NextResponse } from 'next/server';
import { errorCode } from '@/lib/chat';
import { parseKitchen } from '@/lib/kitchen';
import { makeRecipes } from '@/lib/makeRecipes';
import { DetectedItem } from '@/types';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const items = body?.items;
  if (!Array.isArray(items) || !items.length || !items.every((item) => typeof item?.name === 'string')) {
    return NextResponse.json({ error: 'Items array is required' }, { status: 400 });
  }

  try {
    const tools = Array.isArray(body.tools) ? body.tools : undefined;
    return NextResponse.json(await makeRecipes(items as DetectedItem[], parseKitchen(body.kitchen), undefined, tools));
  } catch (error) {
    console.error('Error in recipes API:', errorCode(error));
    return NextResponse.json({ error: 'Failed to generate recipes' }, { status: 502 });
  }
}
