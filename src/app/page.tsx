'use client';

import { FormEvent, useRef, useState } from 'react';
import { Camera, ChefHat, ImageUp } from 'lucide-react';
import { DetectedItem, Recipe } from '@/types';
import RecipeCard from '@/components/RecipeCard';
import CookMode from '@/components/CookMode';
import DataNote, { AI_SERVICE } from '@/components/DataNote';
import ErrorNote, { LIMIT_REACHED } from '@/components/ErrorNote';
import IngredientChips from '@/components/IngredientChips';
import KitchenCard from '@/components/KitchenCard';
import PhotoButton from '@/components/PhotoButton';
import { AvoidMatch, checkRecipe, findAvoidedIn } from '@/lib/avoid';
import { mergeFoods } from '@/lib/foods';
import type { MakeResult } from '@/lib/makeRecipes';
import { shrinkPhoto } from '@/lib/shrinkPhoto';
import { useKitchen } from '@/lib/useKitchen';

type Action = 'photo' | 'text' | 'recipes';

const BUSY: Record<Action, string> = {
  photo: 'Finding ingredients...',
  text: 'Finding ingredients...',
  recipes: 'Making recipes...',
};
const FAILED: Record<Action, string> = {
  photo: "We couldn't find ingredients just now.",
  text: "We couldn't read those ingredients just now.",
  recipes: "We couldn't make recipes just now.",
};

const NO_FOOD = "We couldn't see any food in that photo. Try a closer, brighter one, or type instead.";
const NOT_A_PICTURE = "We couldn't open that picture. Try a JPG, or type your ingredients.";

/** A failure we can explain to the person. */
class Explained extends Error {
  constructor(message: string, readonly canRetry: boolean) {
    super(message);
  }
}

const labels = (matches: AvoidMatch[]) => [...new Set(matches.map(({ label }) => label))].join(', ');

async function post<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { method: 'POST', ...init });
  if (response.status === 429) throw new Explained(LIMIT_REACHED, true);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

export default function Home() {
  const { kitchen, setKitchen, ready, saved } = useKitchen();
  const [detectedItems, setDetectedItems] = useState<DetectedItem[]>([]);
  const [fromPhoto, setFromPhoto] = useState(false);
  const [made, setMade] = useState<MakeResult | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [failed, setFailed] = useState<{ action: Action; message: string; canRetry: boolean } | null>(null);
  const [cookMode, setCookMode] = useState<Recipe | null>(null);
  const [textInput, setTextInput] = useState('');
  const photo = useRef<File | null>(null);

  const blocked = !ready || busy !== null;

  const detect = async (field: 'image' | 'text', value: Blob | string) => {
    const formData = new FormData();
    formData.append(field, value);
    const { items } = await post<{ items: DetectedItem[] }>('/api/detect', { body: formData });
    setDetectedItems((current) => mergeFoods(current, items));
    return items.length;
  };

  const actions: Record<Action, () => Promise<void>> = {
    photo: async () => {
      if (!photo.current) return;
      const small = await shrinkPhoto(photo.current).catch(() => {
        throw new Explained(NOT_A_PICTURE, false);
      });
      if (!(await detect('image', small))) throw new Explained(NO_FOOD, false);
      setFromPhoto(true);
    },
    text: async () => {
      if (!textInput.trim()) return;
      if (!(await detect('text', textInput))) throw new Error('No food in the text');
      setTextInput('');
    },
    recipes: async () => {
      setMade(
        await post<MakeResult>('/api/recipes', {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: detectedItems, kitchen }),
        }),
      );
    },
  };

  const run = async (action: Action) => {
    if (blocked) return;
    setBusy(action);
    setFailed(null);
    try {
      await actions[action]();
    } catch (error) {
      const { message, canRetry } = error instanceof Explained ? error : { message: FAILED[action], canRetry: true };
      setFailed({ action, message, canRetry });
    } finally {
      setBusy(null);
    }
  };

  const pickPhoto = (file: File) => {
    photo.current = file;
    run('photo');
  };

  const clearAll = () => {
    setDetectedItems([]);
    setFromPhoto(false);
    setMade(null);
    setFailed(null);
  };

  const replaceRecipe = (old: Recipe, swapped: Recipe) =>
    setMade((current) =>
      current && { ...current, recipes: current.recipes.map((recipe) => (recipe === old ? swapped : recipe)) },
    );

  // Another tab can add a food to avoid while this one is cooking.
  const cookingAvoided = cookMode ? checkRecipe(cookMode, kitchen) : [];
  if (cookMode && !cookingAvoided.length) {
    return <CookMode recipe={cookMode} kitchen={kitchen} onBack={() => setCookMode(null)} />;
  }

  // Settings can change after recipes were made, so check again on every render.
  const recipes = made?.recipes ?? [];
  const visible = recipes.filter((recipe) => checkRecipe(recipe, kitchen).length === 0);
  const hiddenCount = recipes.length - visible.length;
  const hiddenHere = recipes.flatMap((recipe) => checkRecipe(recipe, kitchen));
  const allAvoided = detectedItems.every((item) => findAvoidedIn(item, kitchen).length > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {cookMode && (
          <div role="alert" className="max-w-2xl mx-auto mb-8 flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4">
            <p>
              {cookMode.title} contains something you avoid ({labels(cookingAvoided)}).
            </p>
            <button onClick={() => setCookMode(null)} className="min-w-11 min-h-11 px-4 bg-white border border-red-300 rounded-lg font-medium hover:bg-red-100">
              OK
            </button>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            <ChefHat className="w-10 h-10 text-green-600" aria-hidden />
            FridgeGenie
          </h1>
          <p className="text-gray-600">Turn your fridge into dinner in 20 seconds</p>
        </div>

        <div className="max-w-2xl mx-auto mb-8 min-h-28">
          {ready && <KitchenCard kitchen={kitchen} onChange={setKitchen} saved={saved} />}
        </div>

        {/* Upload Section */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8">
            <h2 className="text-xl font-semibold mb-4">What&apos;s in your fridge?</h2>

            {/* Image Upload */}
            <div className="mb-6">
              <div className="flex gap-3">
                {/* Android's photo picker has no camera, so touch devices get a button of their own for it. */}
                <PhotoButton
                  camera
                  label="Take a photo"
                  icon={<Camera className="w-8 h-8 text-green-700 mb-2" aria-hidden />}
                  disabled={blocked}
                  onPick={pickPhoto}
                  className="hidden pointer-coarse:flex"
                />
                <PhotoButton
                  label="Choose a photo"
                  icon={<ImageUp className="w-8 h-8 text-green-700 mb-2" aria-hidden />}
                  disabled={blocked}
                  onPick={pickPhoto}
                />
              </div>
              <div className="mt-2 text-sm text-gray-700">
                <p>Your photo goes to {AI_SERVICE} to find food. {"Keep faces and papers out. We don't keep it."}</p>
                <DataNote />
              </div>
            </div>

            {/* Text Input */}
            <form
              className="mb-4"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                run('text');
              }}
            >
              <label htmlFor="ingredients" className="block text-sm font-medium text-gray-700 mb-2">
                Or type ingredients manually:
              </label>
              <div className="flex gap-2">
                <input
                  id="ingredients"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="e.g., chicken breast, broccoli, carrots, onion..."
                  className="flex-1 min-w-0 min-h-11 px-3 text-base border border-gray-400 rounded-lg"
                  disabled={blocked}
                />
                <button
                  aria-label="Add ingredients"
                  disabled={blocked || !textInput.trim()}
                  className="min-h-11 px-4 bg-green-700 text-white rounded-lg hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add
                </button>
              </div>
            </form>

            <div role="status">
              {busy && (
                <div className="text-center text-gray-600">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600 mx-auto" aria-hidden />
                  <p className="mt-2">{BUSY[busy]}</p>
                </div>
              )}
            </div>
            {failed && failed.action !== 'recipes' && <ErrorNote message={failed.message} onRetry={failed.canRetry ? () => run(failed.action) : undefined} />}
          </div>
        </div>

        {/* Ingredients */}
        {detectedItems.length > 0 && (
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Your ingredients</h2>
                <button
                  onClick={clearAll}
                  disabled={busy !== null}
                  className="min-w-11 min-h-11 px-3 text-green-800 font-medium rounded-lg hover:bg-green-50 disabled:opacity-50"
                >
                  Clear all
                </button>
              </div>
              <IngredientChips items={detectedItems} kitchen={kitchen} onUpdate={setDetectedItems} />
              {fromPhoto && <p className="text-sm text-gray-700">Check the list. Photos can miss things.</p>}
              {allAvoided && <p>Everything here is on your avoid list. Add another ingredient.</p>}
              <button
                onClick={() => run('recipes')}
                disabled={blocked || allAvoided}
                className="w-full min-h-11 bg-green-700 text-white py-3 px-6 rounded-xl font-semibold hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy === 'recipes' ? 'Generating Recipes...' : 'Generate Recipes'}
              </button>
              {failed?.action === 'recipes' && <ErrorNote message={failed.message} onRetry={() => run('recipes')} />}
            </div>
          </div>
        )}

        {/* Recipe Cards */}
        {made && (
          <div className="max-w-6xl mx-auto" aria-live="polite">
            {visible.length > 0 && <h2 className="text-2xl font-semibold text-center mb-6">Your Recipe Options</h2>}
            {visible.length === 0 ? (
              <p className="text-center">
                Every recipe contained something you avoid ({labels(hiddenHere.length ? hiddenHere : made.hidden)}). Try adding
                other ingredients.
              </p>
            ) : (
              hiddenCount > 0 && (
                <p className="text-center mb-6">
                  {hiddenCount} {hiddenCount === 1 ? 'recipe' : 'recipes'} hidden: {hiddenCount === 1 ? 'it contains' : 'they contain'}{' '}
                  something you avoid ({labels(hiddenHere)}).
                </p>
              )
            )}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((recipe) => (
                <RecipeCard
                  key={recipes.indexOf(recipe)}
                  recipe={recipe}
                  kitchen={kitchen}
                  onSwap={(swapped) => replaceRecipe(recipe, swapped)}
                  onCookNow={() => setCookMode(recipe)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
