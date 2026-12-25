'use client';

import { FormEvent, useRef, useState } from 'react';
import { X } from 'lucide-react';
import ErrorNote, { LIMIT_REACHED } from '@/components/ErrorNote';
import Sheet from '@/components/Sheet';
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

  return (
    <Sheet dialog={dialog} onClose={onClose} labelledBy="swap-title">
      <div className="mb-4 flex items-center justify-between">
        <h3 id="swap-title" className="text-xl font-bold">Swap ingredient</h3>
        <button onClick={close} aria-label="Close" className="btn btn-link px-0">
          <X className="size-5" aria-hidden />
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
          <label htmlFor="swap-out" className="mb-1 block font-medium">
            Select ingredient to swap:
          </label>
          <select id="swap-out" value={selectedIngredient} onChange={(e) => setSelectedIngredient(e.target.value)} className="field w-full">
            {recipe.ingredients.map((entry, index) => (
              <option key={index} value={entry.item}>
                {entry.item} {entry.amount && `(${entry.amount})`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="swap-in" className="mb-1 block font-medium">
            Replace with:
          </label>
          <input
            id="swap-in"
            type="text"
            value={swapWith}
            onChange={(e) => setSwapWith(e.target.value)}
            placeholder="Chicken, tofu, mushrooms"
            className="field w-full"
          />
        </div>

        {refused.length > 0 && (
          <ErrorNote
            message={`That would add something you avoid (${refused.map(({ label }) => label).join(', ')}). Try another ingredient.`}
          />
        )}
        {failed && <ErrorNote message={failed} onRetry={handleSwap} />}

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={close} className="btn btn-soft min-h-13">
            Cancel
          </button>
          <button type="submit" disabled={!selectedIngredient || !swapWith.trim() || isLoading} className="btn btn-main min-h-13 flex-1">
            {isLoading ? 'Swapping...' : 'Swap'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
