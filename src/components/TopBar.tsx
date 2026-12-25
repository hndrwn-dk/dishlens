import { ReactNode } from 'react';

/** The app's name at the top of every screen, with room for a button on the left. */
export default function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="bar sticky top-0 z-10 pt-[env(safe-area-inset-top)]">
      <div className="shell grid h-14 grid-cols-[1fr_auto_1fr] items-center">
        <div>{children}</div>
        <p className="flex items-center gap-2 font-semibold">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing needs no resizing */}
          <img src="/icon.svg" alt="" width={28} height={28} />
          FridgeGenie
        </p>
      </div>
    </header>
  );
}
