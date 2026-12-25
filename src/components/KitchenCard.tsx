'use client';

import { FormEvent, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import {
  AVOID_IDS,
  AVOID_LABELS,
  AvoidId,
  DEFAULT_KITCHEN,
  Goal,
  Kitchen,
  MAX_CUSTOM,
  MAX_CUSTOM_LENGTH,
  MAX_PEOPLE,
  MIN_PEOPLE,
  parseKitchen,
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

const ROUND_BUTTON =
  'w-11 h-11 flex items-center justify-center rounded-full border border-gray-400 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed';

function summary({ people, avoid, custom, goal }: Kitchen): string {
  const foods = [...avoid.map((id) => AVOID_LABELS[id]), ...custom];
  return [
    `${people} ${people === 1 ? 'person' : 'people'}`,
    foods.length && `Avoid: ${foods.join(', ')}`,
    goal !== 'none' && GOAL_LABELS[goal],
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "peanut" typed by hand means the ready-made Peanuts, which also knows satay and groundnuts. */
function readyMade(food: string): AvoidId | undefined {
  const plain = (text: string) => text.trim().toLowerCase().replace(/s$/, '');
  return AVOID_IDS.find((id) => plain(AVOID_LABELS[id]) === plain(food));
}

export default function KitchenCard({ kitchen, onChange, saved }: KitchenCardProps) {
  const [open, setOpen] = useState(() => summary(kitchen) === summary(DEFAULT_KITCHEN));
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
    const id = readyMade(typed);
    onChange(
      parseKitchen(
        id ? { ...kitchen, avoid: [...kitchen.avoid, id] } : { ...kitchen, custom: [...kitchen.custom, typed] },
      ),
    );
    setTyped('');
  };

  const chip = (label: string, onRemove: () => void) => (
    <li key={label} className="max-w-full flex items-center bg-orange-100 text-orange-900 rounded-full pl-4">
      <span className="font-medium wrap-anywhere min-w-0">{label}</span>
      <button onClick={onRemove} aria-label={`Remove ${label}`} className="w-11 h-11 flex shrink-0 items-center justify-center rounded-full hover:bg-orange-200">
        <X className="w-4 h-4" aria-hidden />
      </button>
    </li>
  );

  return (
    <section aria-labelledby="kitchen-title" className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 text-gray-900">
      <div className="flex items-center justify-between gap-3">
        <h2 id="kitchen-title" className="text-xl font-semibold">My Kitchen</h2>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="min-w-11 min-h-11 px-3 text-green-800 font-medium rounded-lg hover:bg-green-50"
        >
          {open ? 'Done' : 'Edit'}
        </button>
      </div>

      {!open && <p className="text-gray-700 wrap-anywhere">{summary(kitchen)}</p>}
      {!saved && <p role="status" className="mt-2 text-red-800">Could not save on this device.</p>}

      {open && (
        <div className="mt-2 space-y-5">
          <div role="group" aria-labelledby="kitchen-people" className="flex flex-wrap items-center gap-3">
            <span id="kitchen-people" className="font-medium sm:w-28">Cooking for</span>
            <button className={ROUND_BUTTON} aria-label="One person fewer" disabled={kitchen.people <= MIN_PEOPLE} onClick={() => setPeople(kitchen.people - 1)}>
              <Minus className="w-4 h-4" aria-hidden />
            </button>
            <output className="w-6 text-center text-lg font-semibold">{kitchen.people}</output>
            <button className={ROUND_BUTTON} aria-label="One more person" disabled={kitchen.people >= MAX_PEOPLE} onClick={() => setPeople(kitchen.people + 1)}>
              <Plus className="w-4 h-4" aria-hidden />
            </button>
          </div>

          <div role="group" aria-labelledby="kitchen-avoid">
            <div className="flex flex-wrap items-center gap-2">
              <span id="kitchen-avoid" className="font-medium sm:w-28">Avoid</span>
              <ul aria-label="Foods you avoid" className="contents">
                {kitchen.avoid.map((id) => chip(AVOID_LABELS[id], () => toggle(id)))}
                {kitchen.custom.map((food) =>
                  chip(food, () => onChange({ ...kitchen, custom: kitchen.custom.filter((other) => other !== food) })),
                )}
              </ul>
              <button
                onClick={() => setPicking(!picking)}
                aria-expanded={picking}
                aria-label={picking ? 'Close food list' : 'Add food to avoid'}
                className="min-h-11 px-4 border border-gray-400 rounded-full font-medium hover:bg-gray-100"
              >
                {picking ? 'Close' : '+ Add'}
              </button>
            </div>

            {picking && (
              <div className="mt-3 p-3 bg-gray-50 rounded-xl space-y-3">
                <div className="flex flex-wrap gap-2">
                  {AVOID_IDS.map((id) => {
                    const on = kitchen.avoid.includes(id);
                    return (
                      <button
                        key={id}
                        onClick={() => toggle(id)}
                        aria-pressed={on}
                        className={`min-h-11 px-4 rounded-full border flex items-center gap-1 ${on ? 'bg-orange-100 border-orange-700 text-orange-900 font-medium' : 'bg-white border-gray-400 hover:bg-gray-100'}`}
                      >
                        {on && <Check className="w-4 h-4" aria-hidden />}
                        {AVOID_LABELS[id]}
                      </button>
                    );
                  })}
                </div>
                <form onSubmit={addTyped} className="flex gap-2">
                  <input
                    aria-label="Another food to avoid"
                    placeholder="Another food"
                    value={typed}
                    maxLength={MAX_CUSTOM_LENGTH}
                    onChange={(event) => setTyped(event.target.value)}
                    className="flex-1 min-w-0 min-h-11 px-3 text-base bg-white border border-gray-400 rounded-lg"
                  />
                  <button
                    disabled={!typed.trim() || kitchen.custom.length >= MAX_CUSTOM}
                    className="min-h-11 px-4 bg-green-700 text-white rounded-lg hover:bg-green-800 disabled:opacity-50"
                  >
                    Add food
                  </button>
                </form>
              </div>
            )}

            <div className="mt-2 text-sm text-gray-700 space-y-1">
              {kitchen.avoid.includes('halal') && (
                <p>{"No pork or alcohol. We can't tell if meat is halal-certified."}</p>
              )}
              {kitchen.custom.length > 0 && (
                <p className="wrap-anywhere">{kitchen.custom.join(', ')}: checked by name only</p>
              )}
            </div>
          </div>

          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="float-left font-medium sm:w-28 pr-2">Goal</legend>
            {(Object.keys(GOAL_LABELS) as Goal[]).map((goal) => (
              <label
                key={goal}
                className={`min-h-11 px-4 rounded-full border flex items-center gap-2 cursor-pointer ${kitchen.goal === goal ? 'bg-green-100 border-green-700 font-medium' : 'border-gray-400 hover:bg-gray-100'}`}
              >
                <input
                  type="radio"
                  name="kitchen-goal"
                  checked={kitchen.goal === goal}
                  onChange={() => onChange({ ...kitchen, goal })}
                  className="w-4 h-4 accent-green-700"
                />
                {GOAL_LABELS[goal]}
              </label>
            ))}
          </fieldset>

          <p className="text-sm text-gray-700">Used to make your recipes. Saved only on this device.</p>
        </div>
      )}
    </section>
  );
}
