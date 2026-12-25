'use client';

import { useRef, useState } from 'react';
import Sheet from '@/components/Sheet';

const AI = process.env.AI_NAME!; // set in next.config.ts

/** "Google's AI", or "an outside AI service" when we don't know its name. */
export const AI_SERVICE = AI.startsWith('an ') ? AI : `${AI}'s AI`;

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

export default function DataNote() {
  const [opened, setOpened] = useState<number | null>(null); // a new number each time, so it can open while closing
  return (
    <>
      <button
        type="button"
        onClick={() => setOpened(Date.now())}
        className="min-h-11 rounded-lg font-medium text-tomato underline underline-offset-4"
      >
        How your data is used
      </button>
      {opened && <DataWindow key={opened} onClose={() => setOpened(null)} />}
    </>
  );
}

function DataWindow({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <Sheet dialog={dialog} onClose={onClose} labelledBy="data-title">
      <div className="space-y-3 text-base">
        <h2 id="data-title" className="text-xl font-bold">How your data is used</h2>
        <p>
          Photos, ingredients and My Kitchen choices are sent to {AI} to find food and make recipes. {capital(AI)} may keep
          them, use them to improve its products, and have people review them.
        </p>
        <p>{"We don't send your name and don't keep any of it. Don't include anything private."}</p>
        <button onClick={() => dialog.current?.close()} className="btn btn-main min-h-13 w-full">
          OK
        </button>
      </div>
    </Sheet>
  );
}
