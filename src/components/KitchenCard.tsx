'use client';

import { FormEvent, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import DataNote, { AI_SERVICE } from '@/components/DataNote';
import ErrorNote from '@/components/ErrorNote';
import {
  addFoods,
  AVOID_LABELS,
  AvoidId,
  DEFAULT_KITCHEN,
  DIET_IDS,
  FOOD_IDS,
  Goal,
  Kitchen,
  MAX_CUSTOM,
  MAX_PEOPLE,
  MIN_PEOPLE,
  parseKitchen,
  splitAvoid,
} from '@/lib/kitchen';

interface KitchenCardProps {
  kitchen: Kitchen;
  onChange: (kitchen: Kitchen) => void;
  saved: boolean;
}

const GOAL_LABELS: Record<Goal, string> = {
  none: 'None',
  'less-sugar': 'Less sugar',
  'more-protein': 'More protein',
};

const isUntouched = ({ people, avoid, custom, goal }: Kitchen) =>
  people === DEFAULT_KITCHEN.people && !avoid.length && !custom.length && goal === DEFAULT_KITCHEN.goal;

export default function KitchenCard({ kitchen, onChange, saved }: KitchenCardProps) {
  const [open, setOpen] = useState(() => isUntouched(kitchen));
  const [picking, setPicking] = useState(false);
  const [typed, setTyped] = useState('');

  const toggle = (id: AvoidId) =>
    onChange(
      parseKitchen({
        ...kitchen,
        avoid: kitchen.avoid.includes(id) ? kitchen.avoid.filter((other) => other !== id) : [...kitchen.avoid, id],
      }),
    );
  const setPeople = (people: number) => onChange(parseKitchen({ ...kitchen, people }));

  const addTyped = (event: FormEvent) => {
    event.preventDefault();
    onChange(addFoods(kitchen, typed));
    setTyped('');
  };

  const { diets, foods } = splitAvoid(kitchen);

  const chip = (label: string, onRemove: () => void) => (
    <li key={label} className="chip bg-sand text-sand-ink">
      <span className="min-w-0 wrap-anywhere">{label}</span>
      <button onClick={onRemove} aria-label={`Remove ${label}`} className="btn shrink-0 rounded-full px-0 hover:bg-black/5">
        <X className="size-4" aria-hidden />
      </button>
    </li>
  );

  const choice = (id: AvoidId, chosen: string) => {
    const on = kitchen.avoid.includes(id);
    return (
      <button
        key={id}
        onClick={() => toggle(id)}
        aria-pressed={on}
        className={`btn rounded-full border ${on ? chosen : 'border-edge bg-card font-normal'}`}
      >
        {on && <Check className="size-4" aria-hidden />}
        {AVOID_LABELS[id]}
      </button>
    );
  };

  return (
    <section aria-labelledby="kitchen-title" className="panel">
      <div className="flex items-center justify-between gap-3">
        <h2 id="kitchen-title" className="text-xl font-bold">My Kitchen</h2>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn btn-link -mr-2">
          {open ? 'Done' : 'Edit'}
        </button>
      </div>

      {!open && (
        <>
          <p className="text-quiet">
            {[`Cooking for ${kitchen.people}`, ...diets, kitchen.goal !== 'none' && GOAL_LABELS[kitchen.goal]]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {foods.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-medium">Avoid:</span>
              <ul aria-label="Foods you avoid" className="contents">
                {foods.map((food) => (
                  <li key={food} className="max-w-full rounded-2xl bg-sand px-3 py-1 font-medium wrap-anywhere text-sand-ink">
                    {food}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {!saved && (
        <div className="mt-2">
          <ErrorNote message="Could not save on this device." />
        </div>
      )}

      {open && (
        <div className="mt-2 space-y-6">
          <div role="group" aria-labelledby="kitchen-people" className="flex flex-wrap items-center gap-3">
            <span id="kitchen-people" className="mr-auto font-medium">Cooking for</span>
            <button className="btn btn-soft rounded-full px-0" aria-label="One person fewer" disabled={kitchen.people <= MIN_PEOPLE} onClick={() => setPeople(kitchen.people - 1)}>
              <Minus className="size-4" aria-hidden />
            </button>
            <output className="w-8 text-center text-2xl font-bold tabular-nums">{kitchen.people}</output>
            <button className="btn btn-soft rounded-full px-0" aria-label="One more person" disabled={kitchen.people >= MAX_PEOPLE} onClick={() => setPeople(kitchen.people + 1)}>
              <Plus className="size-4" aria-hidden />
            </button>
          </div>

          <div role="group" aria-labelledby="kitchen-diet">
            <p id="kitchen-diet" className="mb-2 font-medium">Diet</p>
            <div className="flex flex-wrap gap-2">
              {DIET_IDS.map((id) => choice(id, 'border-tomato bg-blush text-tomato'))}
            </div>
            {kitchen.avoid.includes('halal') && (
              <p className="mt-2 text-sm text-quiet">{"No pork or alcohol. We can't tell if meat is halal-certified."}</p>
            )}
          </div>

          <div role="group" aria-labelledby="kitchen-avoid">
            <p id="kitchen-avoid" className="mb-2 font-medium">Foods to avoid</p>
            <div className="flex flex-wrap items-center gap-2">
              <ul aria-label="Foods you avoid" className="contents">
                {FOOD_IDS.filter((id) => kitchen.avoid.includes(id)).map((id) => chip(AVOID_LABELS[id], () => toggle(id)))}
                {kitchen.custom.map((food) =>
                  chip(food, () => onChange({ ...kitchen, custom: kitchen.custom.filter((other) => other !== food) })),
                )}
              </ul>
              <button
                onClick={() => setPicking(!picking)}
                aria-expanded={picking}
                aria-label={picking ? 'Close food list' : 'Add food to avoid'}
                className="btn btn-soft rounded-full"
              >
                {picking ? 'Close' : '+ Add'}
              </button>
            </div>

            {picking && (
              <div className="mt-3 space-y-3 rounded-2xl bg-page p-3">
                <div className="flex flex-wrap gap-2">
                  {FOOD_IDS.map((id) => choice(id, 'border-sand-ink bg-sand text-sand-ink'))}
                </div>
                <form onSubmit={addTyped} className="flex gap-2">
                  <input
                    aria-label="Another food to avoid"
                    placeholder="Another food"
                    value={typed}
                    maxLength={200}
                    onChange={(event) => setTyped(event.target.value)}
                    className="field flex-1"
                  />
                  <button disabled={!typed.trim() || kitchen.custom.length >= MAX_CUSTOM} className="btn btn-soft">
                    Add food
                  </button>
                </form>
              </div>
            )}

            {kitchen.custom.length > 0 && (
              <p className="mt-2 text-sm wrap-anywhere text-quiet">{kitchen.custom.join(', ')}: checked by name only</p>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 font-medium">Goal</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(GOAL_LABELS) as Goal[]).map((goal) => (
                <label
                  key={goal}
                  className={`btn rounded-full border ${kitchen.goal === goal ? 'border-tomato bg-blush text-tomato' : 'border-edge font-normal'}`}
                >
                  <input
                    type="radio"
                    name="kitchen-goal"
                    checked={kitchen.goal === goal}
                    onChange={() => onChange({ ...kitchen, goal })}
                    className="size-4 accent-tomato"
                  />
                  {GOAL_LABELS[goal]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="text-sm text-quiet">
            <p>Sent to {AI_SERVICE} to make your recipes. Saved only on this device.</p>
            <DataNote />
          </div>
        </div>
      )}
    </section>
  );
}
