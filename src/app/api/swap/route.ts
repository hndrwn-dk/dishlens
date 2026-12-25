import { NextRequest, NextResponse } from 'next/server';
import { errorCode } from '@/lib/chat';
import { parseKitchen } from '@/lib/kitchen';
import { toRecipe } from '@/lib/recipe';
import { swapRecipe } from '@/lib/swapRecipe';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const recipe = toRecipe(body?.recipe);
  const swapOut = text(body?.swapOut);
  const swapIn = text(body?.swapIn);
  if (!recipe || !swapOut || !swapIn) {
    return NextResponse.json({ error: 'Recipe, swapOut, and swapIn are required' }, { status: 400 });
  }

  try {
    const result = await swapRecipe(recipe, swapOut, swapIn, parseKitchen(body.kitchen));
    return result.ok
      ? NextResponse.json({ recipe: result.recipe })
      : NextResponse.json({ avoided: result.avoided }, { status: 422 });
  } catch (error) {
    console.error('Error in swap API:', errorCode(error));
    return NextResponse.json({ error: 'Failed to swap ingredient' }, { status: 502 });
  }
}
