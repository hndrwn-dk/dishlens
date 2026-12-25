import { ReactNode, RefObject, useEffect, useRef } from 'react';

interface SheetProps {
  dialog: RefObject<HTMLDialogElement | null>;
  labelledBy: string;
  onClose: () => void; // called once the window has finished closing
  children: ReactNode;
}

/** A window that rises from the bottom on phones and sits in the middle on larger screens. */
export default function Sheet({ dialog, labelledBy, onClose, children }: SheetProps) {
  const mounted = useRef(false);

  // A native modal keeps focus inside, closes on Escape and gives focus back afterwards.
  useEffect(() => {
    mounted.current = true;
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => {
      mounted.current = false;
    };
  }, [dialog]);

  const finish = async () => {
    await Promise.allSettled(dialog.current?.getAnimations().map(({ finished }) => finished) ?? []);
    if (mounted.current) onClose();
  };

  return (
    <dialog ref={dialog} onClose={finish} aria-labelledby={labelledBy} className="sheet">
      {children}
    </dialog>
  );
}
