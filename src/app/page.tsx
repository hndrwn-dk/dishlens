'use client';

import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, ImageUp } from 'lucide-react';
import { DetectedItem, Recipe } from '@/types';
import RecipeCard from '@/components/RecipeCard';
import CookMode from '@/components/CookMode';
import DataNote, { AI_SERVICE } from '@/components/DataNote';
import ErrorNote, { LIMIT_REACHED } from '@/components/ErrorNote';
import IngredientChips from '@/components/IngredientChips';
import KitchenCard from '@/components/KitchenCard';
import PhotoButton from '@/components/PhotoButton';
import TopBar from '@/components/TopBar';
import { checkRecipe, describeMatches, findAvoidedIn } from '@/lib/avoid';
import { mergeFoods } from '@/lib/foods';
import { barSummary } from '@/lib/kitchen';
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


async function post<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { method: 'POST', ...init });
  if (response.status === 429) throw new Explained(LIMIT_REACHED, true);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

/** Kept outside the page's code so that React runs it only when the note appears. */
const showNote = (note: HTMLElement | null) => note?.scrollIntoView({ block: 'nearest' });

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-3 text-quiet">
      <span className="size-5 animate-spin rounded-full border-2 border-blush border-t-tomato motion-reduce:animate-pulse" aria-hidden />
      {children}
    </p>
  );
}

export default function Home() {
  const { kitchen, setKitchen, ready, saved, cameAlong, hideCameAlong } = useKitchen();
  const [detectedItems, setDetectedItems] = useState<DetectedItem[]>([]);
  const [fromPhoto, setFromPhoto] = useState(false);
  const [made, setMade] = useState<MakeResult | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [failed, setFailed] = useState<{ action: Action; message: string; canRetry: boolean } | null>(null);
  const [cookMode, setCookMode] = useState<Recipe | null>(null);
  const [textInput, setTextInput] = useState('');
  const photo = useRef<File | null>(null);
  const [arrivals, setArrivals] = useState(0); // counts the times the page should move to the recipes
  const arrival = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useEffect(() => {
    if (!arrivals) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    arrival.current?.focus({ preventScroll: true }); // screen readers start reading here
    arrival.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [arrivals]);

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
      setArrivals((count) => count + 1);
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
  const stopped = cookingAvoided.length > 0;
  useEffect(() => {
    if (stopped) window.scrollTo(0, 0); // the reason is at the top
  }, [stopped]);

  if (cookMode && !stopped) {
    const leave = () => {
      setCookMode(null);
      setArrivals((count) => count + 1);
    };
    return <CookMode recipe={cookMode} kitchen={kitchen} onBack={leave} />;
  }

  // Settings can change after recipes were made, so check again on every render.
  const recipes = made?.recipes ?? [];
  const visible = recipes.filter((recipe) => checkRecipe(recipe, kitchen).length === 0);
  const hiddenCount = recipes.length - visible.length;
  const hiddenHere = recipes.flatMap((recipe) => checkRecipe(recipe, kitchen));
  const allAvoided = detectedItems.every((item) => findAvoidedIn(item, kitchen).length > 0);

  return (
    <>
      <TopBar />
      <main className="shell pb-10">
        <div className="mx-auto max-w-2xl space-y-4">
          {cookMode && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-alert p-3 text-alert-ink">
              <CircleAlert className="size-5 shrink-0" aria-hidden />
              <p className="min-w-40 flex-1 wrap-anywhere">
                {cookMode.title} contains {describeMatches(cookingAvoided)}.
              </p>
              <button onClick={() => setCookMode(null)} className="btn border border-alert-ink bg-white">
                OK
              </button>
            </div>
          )}

          <h1 className="title px-1 pt-3">What&apos;s in your fridge?</h1>

          {cameAlong && (
            <div role="status" className="flex items-center gap-3 rounded-2xl bg-leaf p-3 text-leaf-ink">
              <p className="flex-1 font-medium">Your My Kitchen settings came with you. Please check them.</p>
              <button onClick={hideCameAlong} className="btn border border-leaf-ink bg-white">
                OK
              </button>
            </div>
          )}

          <section aria-label="Photo or text" className="panel space-y-4">
            <div>
              {/* Android's photo picker has no camera, so touch devices get a button of their own for it. */}
              <PhotoButton
                camera
                label="Take a photo"
                icon={<Camera className="size-7" aria-hidden />}
                disabled={blocked}
                onPick={pickPhoto}
                className="btn-main min-h-24 text-xl not-pointer-coarse:hidden"
              />
              <PhotoButton
                label="Choose a photo"
                icon={<ImageUp className="size-6" aria-hidden />}
                disabled={blocked}
                onPick={pickPhoto}
                className="choose-photo"
              />
              <div className="mt-2 text-sm text-quiet">
                <p>Your photo goes to {AI_SERVICE} to find food. {"Keep faces and papers out. We don't keep it."}</p>
                <DataNote />
              </div>
            </div>

            <form
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                run('text');
              }}
            >
              <label htmlFor="ingredients" className="mb-1 block font-medium">
                Or type your ingredients
              </label>
              <div className="flex gap-2">
                <input
                  id="ingredients"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Eggs, rice, carrots"
                  className="field flex-1"
                  disabled={blocked}
                />
                <button aria-label="Add ingredients" disabled={blocked || !textInput.trim()} className="btn btn-soft">
                  Add
                </button>
              </div>
            </form>

            <div role="status" className="empty:hidden">
              {busy && busy !== 'recipes' && <Waiting>{BUSY[busy]}</Waiting>}
            </div>
            {failed && failed.action !== 'recipes' && (
              <ErrorNote message={failed.message} onRetry={failed.canRetry ? () => run(failed.action) : undefined} />
            )}
          </section>

          {detectedItems.length > 0 && (
            <section aria-labelledby="ingredients-title" className="panel space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 id="ingredients-title" className="text-xl font-bold">Your ingredients</h2>
                <button onClick={clearAll} disabled={busy !== null} className="btn btn-link -mr-2">
                  Clear all
                </button>
              </div>
              <IngredientChips items={detectedItems} kitchen={kitchen} onUpdate={setDetectedItems} />
              {fromPhoto && <p className="text-sm text-quiet">Check the list. Photos can miss things.</p>}
              {allAvoided && <p>Nothing here fits My Kitchen. Add another ingredient.</p>}
            </section>
          )}

          <div className="min-h-28">{ready && <KitchenCard kitchen={kitchen} onChange={setKitchen} saved={saved} />}</div>

          {/* Above the bar and not in it: there it would hide most of a small screen. */}
          {failed?.action === 'recipes' && (
            <div ref={showNote}>
              <ErrorNote message={failed.message} onRetry={() => run('recipes')} />
            </div>
          )}

          {/* Stays at the bottom of the screen until the page is scrolled past it. */}
          {detectedItems.length > 0 && (
            <div className="bar sticky bottom-0 -mx-4 space-y-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <p className="text-center text-sm font-medium wrap-anywhere">{barSummary(kitchen)}</p>
              <button onClick={() => run('recipes')} disabled={blocked || allAvoided} className="btn btn-main min-h-14 w-full text-lg">
                Make recipes
              </button>
              <div role="status" className="empty:hidden">
                {busy === 'recipes' && <Waiting>{BUSY.recipes}</Waiting>}
              </div>
            </div>
          )}
        </div>

        {made && (
          <section aria-label="Recipes" className="pt-8">
            {visible.length === 0 ? (
              <p ref={arrival} tabIndex={-1} className="mx-auto max-w-2xl text-lg wrap-anywhere">
                Every recipe contained {describeMatches(hiddenHere.length ? hiddenHere : made.hidden)}. Try adding
                other ingredients.
              </p>
            ) : (
              <>
                <h2 ref={arrival} tabIndex={-1} className="title mb-4 px-1">
                  Dinner ideas
                </h2>
                <p role="status" className="mb-4 px-1 wrap-anywhere empty:hidden">
                  {hiddenCount > 0 &&
                    `${hiddenCount} ${hiddenCount === 1 ? 'recipe hidden: it contains' : 'recipes hidden: they contain'} ${describeMatches(hiddenHere)}.`}
                </p>
              </>
            )}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
          </section>
        )}
      </main>
    </>
  );
}
