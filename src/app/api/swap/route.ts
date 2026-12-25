import { NextRequest, NextResponse } from 'next/server';
import { errorCode } from '@/lib/chat';
import { parseKitchen } from '@/lib/kitchen';
import { swapIngredient } from '@/lib/llm';
import { scoreRecipe } from '@/lib/score';

export async function POST(req: NextRequest) {
  try {
    const { recipe, swapOut, swapIn, kitchen } = await req.json();

    if (!recipe || !swapOut || !swapIn) {
      return NextResponse.json({ error: 'Recipe, swapOut, and swapIn are required' }, { status: 400 });
    }

    const updatedRecipe = await swapIngredient(recipe, swapOut, swapIn, parseKitchen(kitchen));
    
    // Re-score the updated recipe
    const scoredRecipe = { ...updatedRecipe, score: scoreRecipe(updatedRecipe) };

    return NextResponse.json({ recipe: scoredRecipe });
  } catch (error) {
    console.error('Error in swap API:', errorCode(error));
    return NextResponse.json({ error: 'Failed to swap ingredient' }, { status: 500 });
  }
}