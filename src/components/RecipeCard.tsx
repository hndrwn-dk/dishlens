'use client';

import { useState } from 'react';
import { Kitchen } from '@/lib/kitchen';
import { Recipe } from '@/types';
import LabelNote from './LabelNote';
import SwapModal from './SwapModal';

interface RecipeCardProps {
  recipe: Recipe;
  kitchen: Kitchen;
  onSwap: (recipe: Recipe) => void;
  onCookNow: () => void;
}

export default function RecipeCard({ recipe, kitchen, onSwap, onCookNow }: RecipeCardProps) {
  const [swapping, setSwapping] = useState<{ item: string; id: number } | null>(null);

  const facts = [
    `${recipe.total_time_min} min`,
    recipe.difficulty[0].toUpperCase() + recipe.difficulty.slice(1),
    `${recipe.servings} ${recipe.servings === 1 ? 'serving' : 'servings'}`,
    recipe.calories_est && `${recipe.calories_est} cal`,
    recipe.protein_g_est && `${recipe.protein_g_est} g protein`,
  ]
    .filter((fact) => typeof fact === 'string')
    .map((fact) => fact.replaceAll(' ', '\u00a0')); // keeps "35 g protein" on one line

  return (
    <>
      <article className="panel flex flex-col gap-3">
        <div>
          <h3 className="text-xl leading-tight font-bold wrap-anywhere">{recipe.title}</h3>
          <p className="mt-1 text-quiet">{facts.join(' · ')}</p>
        </div>

        <ul aria-label="Ingredients in this recipe">
          {recipe.ingredients.map(({ item, amount }, index) => (
            <li key={index} className="flex items-center justify-between gap-2">
              <span className="min-w-0 wrap-anywhere">
                {item} {amount && <span className="text-quiet">{amount}</span>}
              </span>
              <button
                onClick={() => setSwapping({ item, id: Date.now() })}
                aria-label={`Swap ${item}`}
                className="btn btn-link -mr-2 shrink-0 px-2"
              >
                Swap
              </button>
            </li>
          ))}
        </ul>

        {recipe.pantry_used.length > 0 && (
          <p className="text-sm wrap-anywhere text-quiet">From your pantry: {recipe.pantry_used.join(', ')}</p>
        )}

        <div className="mt-auto space-y-3">
          <LabelNote kitchen={kitchen} />
          <button onClick={onCookNow} className="btn btn-main min-h-13 w-full text-lg">
            Cook this
          </button>
        </div>
      </article>

      {swapping && (
        <SwapModal
          key={swapping.id} // a new window each time, so one can open while the last is closing
          recipe={recipe}
          ingredient={swapping.item}
          kitchen={kitchen}
          onSwap={onSwap}
          onClose={() => setSwapping(null)}
        />
      )}
    </>
  );
}
