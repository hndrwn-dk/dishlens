'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import ErrorNote, { LIMIT_REACHED } from '@/components/ErrorNote';
import { AvoidMatch } from '@/lib/avoid';
import { Kitchen } from '@/lib/kitchen';
import { Recipe } from '@/types';

const FAILED = "We couldn't swap that just now.";

interface SwapModalProps {
  recipe: Recipe;
  ingredient: string; // chosen when the window opens
  kitchen: Kitchen;
  onSwap: (recipe: Recipe) => void;
  onClose: () => void;
}

export default function SwapModal({ recipe, ingredient, kitchen, onSwap, onClose }: SwapModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selectedIngredient, setSelectedIngredient] = useState(ingredient);
  const [swapWith, setSwapWith] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [refused, setRefused] = useState<AvoidMatch[]>([]);
  const [failed, setFailed] = useState<string | null>(null);

  // A native modal keeps focus inside, closes on Escape and gives focus back afterwards.
  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
  }, []);
  const close = () => dialog.current?.close();

  const handleSwap = async () => {
    if (!selectedIngredient || !swapWith.trim() || isLoading) return;

    setIsLoading(true);
    setRefused([]);
    setFailed(null);
    try {
      const response = await fetch('/api/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipe, swapOut: selectedIngredient, swapIn: swapWith, kitchen }),
      });
      const data = await response.json();
      if (!dialog.current?.open) return; // closed while waiting: keep the recipe as it was
      if (response.status === 422) {
        setRefused(data.avoided);
      } else if (response.ok) {
        onSwap(data.recipe);
        close();
      } else {
        setFailed(response.status === 429 ? LIMIT_REACHED : FAILED);
      }
    } catch {
      setFailed(FAILED);
    } finally {
      setIsLoading(false);
    }
  };

  const field = 'w-full min-h-11 px-3 text-base bg-white border border-gray-400 rounded-lg';

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="swap-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-white text-gray-900 rounded-2xl p-6 backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 id="swap-title" className="text-lg font-semibold">Swap Ingredient</h3>
        <button onClick={close} aria-label="Close" className="w-11 h-11 flex items-center justify-center rounded-full text-gray-600 hover:bg-gray-100">
          <X className="w-5 h-5" aria-hidden />
        </button>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          handleSwap();
        }}
      >
        <div>
          <label htmlFor="swap-out" className="block text-sm font-medium text-gray-700 mb-2">
            Select ingredient to swap:
          </label>
          <select id="swap-out" value={selectedIngredient} onChange={(e) => setSelectedIngredient(e.target.value)} className={field}>
            {recipe.ingredients.map((entry, index) => (
              <option key={index} value={entry.item}>
                {entry.item} {entry.amount && `(${entry.amount})`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="swap-in" className="block text-sm font-medium text-gray-700 mb-2">
            Replace with:
          </label>
          <input
            id="swap-in"
            type="text"
            value={swapWith}
            onChange={(e) => setSwapWith(e.target.value)}
            placeholder="e.g., chicken, tofu, mushrooms..."
            className={field}
          />
        </div>

        {refused.length > 0 && (
          <p role="alert" className="bg-red-50 text-red-800 rounded-lg p-3">
            That would add something you avoid ({refused.map(({ label }) => label).join(', ')}). Try another ingredient.
          </p>
        )}
        {failed && <ErrorNote message={failed} onRetry={handleSwap} />}

        <div className="flex gap-3 pt-4">
          <button type="button" onClick={close} className="flex-1 min-h-11 px-4 border border-gray-400 text-gray-700 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!selectedIngredient || !swapWith.trim() || isLoading}
            className="flex-1 min-h-11 px-4 bg-green-700 text-white rounded-lg hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? 'Swapping...' : 'Swap'} <ArrowRight className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </form>
    </dialog>
  );
}
