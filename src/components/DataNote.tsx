'use client';

import { useEffect, useRef, useState } from 'react';

const AI = process.env.AI_NAME!; // set in next.config.ts

/** "Google's AI", or "an outside AI service" when we don't know its name. */
export const AI_SERVICE = AI.startsWith('an ') ? AI : `${AI}'s AI`;

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

export default function DataNote() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 text-sm text-green-800 font-medium underline underline-offset-4 rounded-lg"
      >
        How your data is used
      </button>
      {open && <DataWindow onClose={() => setOpen(false)} />}
    </>
  );
}

function DataWindow({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  // A native modal keeps focus inside, closes on Escape and gives focus back afterwards.
  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="How your data is used"
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-white text-gray-900 text-left rounded-2xl p-6 space-y-3 backdrop:bg-black/50"
    >
      <h2 className="text-lg font-semibold">How your data is used</h2>
      <p>
        Photos, ingredients and My Kitchen choices are sent to {AI} to find food and make recipes. {capital(AI)} may keep
        them, use them to improve its products, and have people review them.
      </p>
      <p>{"We don't send your name and don't keep any of it. Don't include anything private."}</p>
      <button
        onClick={() => dialog.current?.close()}
        className="w-full min-h-11 px-4 bg-green-700 text-white rounded-lg hover:bg-green-800"
      >
        OK
      </button>
    </dialog>
  );
}
