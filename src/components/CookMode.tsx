'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import LabelNote from '@/components/LabelNote';
import StepTimer from '@/components/StepTimer';
import TopBar from '@/components/TopBar';
import { Kitchen } from '@/lib/kitchen';
import { Recipe } from '@/types';

interface CookModeProps {
  recipe: Recipe;
  kitchen: Kitchen;
  onBack: () => void;
}

/** Seconds named in a step: "bake 12 min" is 720. */
function secondsIn(step: string): number {
  const match = step.match(/(\d+)\s*min/);
  return match ? parseInt(match[1]) * 60 : 0;
}

export default function CookMode({ recipe, kitchen, onBack }: CookModeProps) {
  const [current, setCurrent] = useState(0);
  const { steps, ingredients } = recipe;
  const isLast = current === steps.length - 1;
  const seconds = secondsIn(steps[current]);

  // The step is at the top, and people may have scrolled down to the ingredients.
  // The braces matter: scrollTo can return a promise, which React would try to call as a clean-up.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [current]);

  const facts = [
    ['Total time', `${recipe.total_time_min} min`],
    ['Difficulty', recipe.difficulty],
    ['Servings', recipe.servings],
    ['Calories', recipe.calories_est && `${recipe.calories_est} per serving`],
  ].filter(([, value]) => value);

  return (
    <>
      <TopBar>
        <button onClick={onBack} aria-label="Back to recipes" className="btn btn-link -ml-3 gap-0 px-2">
          <ChevronLeft className="size-6" aria-hidden />
          Recipes
        </button>
      </TopBar>

      <main className="shell grid flex-1 content-start items-start gap-4 pt-3 pb-6 lg:grid-cols-[3fr_2fr] lg:gap-8">
        <div className="min-w-0 space-y-4">
          <h1 className="px-1 text-lg font-semibold wrap-anywhere text-quiet">{recipe.title}</h1>
          <div className="h-1.5 overflow-hidden rounded-full bg-blush" aria-hidden>
            <div
              className="h-full origin-left rounded-full bg-tomato transition-transform duration-300 motion-reduce:transition-none"
              style={{ transform: `scaleX(${(current + 1) / steps.length})` }}
            />
          </div>
          <div aria-live="polite" className="px-1">
            <h2 className="font-semibold text-quiet">
              Step {current + 1} of {steps.length}
            </h2>
            <p key={current} className="step mt-1 text-[1.75rem] leading-tight font-semibold tracking-tight wrap-anywhere sm:text-4xl sm:leading-tight">
              {steps[current]}
            </p>
          </div>
          {seconds > 0 && <StepTimer key={current} seconds={seconds} />}
          <LabelNote kitchen={kitchen} />
        </div>

        <div className="min-w-0 space-y-4">
          <section aria-labelledby="cook-ingredients" className="panel">
            <h2 id="cook-ingredients" className="mb-2 text-xl font-bold">Ingredients</h2>
            <ul className="space-y-1">
              {ingredients.map(({ item, amount }, index) => (
                <li key={index} className="wrap-anywhere">
                  {item} {amount && <span className="text-quiet">{amount}</span>}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="cook-steps" className="panel">
            <h2 id="cook-steps" className="mb-2 text-xl font-bold">All steps</h2>
            <ol className="-mx-2">
              {steps.map((step, index) => (
                <li key={index}>
                  <button
                    onClick={() => setCurrent(index)}
                    aria-current={index === current ? 'step' : undefined}
                    className={`btn w-full items-start justify-start px-2 text-left font-normal ${index === current ? 'bg-blush' : 'hover:bg-page'}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center font-semibold text-tomato">
                      {index < current ? <Check className="size-4" aria-label="Done" /> : index + 1}
                    </span>
                    <span className="min-w-0 wrap-anywhere">{step}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="cook-facts" className="panel">
            <h2 id="cook-facts" className="mb-2 text-xl font-bold">About this recipe</h2>
            <dl className="space-y-1">
              {facts.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-3">
                  <dt className="text-quiet">{name}</dt>
                  <dd className="font-medium first-letter:uppercase">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>

      <div className="bar sticky bottom-0 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="shell flex gap-3">
          <button onClick={() => setCurrent(current - 1)} disabled={current === 0} className="btn btn-soft min-h-14 px-6 text-lg">
            Back
          </button>
          <button onClick={() => (isLast ? onBack() : setCurrent(current + 1))} className="btn btn-main min-h-14 flex-1 text-lg">
            {isLast ? 'Finish' : 'Next step'}
          </button>
        </div>
      </div>
    </>
  );
}
