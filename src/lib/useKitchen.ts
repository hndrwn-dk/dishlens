import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_KITCHEN, Kitchen, parseKitchen } from './kitchen';
import { kitchenFrom, newAddress, OLD_HOST } from './move';

const STORAGE_KEY = 'dishlens.kitchen.v1';

function read(saved: string | null): Kitchen {
  try {
    return parseKitchen(JSON.parse(saved ?? 'null'));
  } catch {
    return DEFAULT_KITCHEN;
  }
}

function savedText(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage is blocked
  }
}

/** The kitchen settings kept in this browser. Wait for `ready` before using them: until then they are only defaults. */
export function useKitchen() {
  const [kitchen, setState] = useState(DEFAULT_KITCHEN);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);
  const [cameAlong, setCameAlong] = useState(false);

  const setKitchen = useCallback((next: Kitchen) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, []);

  useEffect(() => {
    const text = savedText();
    if (location.hostname === OLD_HOST) {
      location.replace(newAddress(text)); // never ready here, so nobody starts something that would be lost
      return;
    }

    const brought = kitchenFrom(location.hash);
    if (brought) history.replaceState(null, '', location.pathname + location.search);
    // Anyone can make such a link, so it must never replace a saved avoid list.
    if (brought && text === null) {
      setKitchen(brought);
      setCameAlong(true);
    } else {
      setState(read(text));
    }
    setReady(true);

    const followOtherTabs = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setState(read(event.newValue));
    };
    window.addEventListener('storage', followOtherTabs);
    return () => window.removeEventListener('storage', followOtherTabs);
  }, [setKitchen]);

  return { kitchen, setKitchen, ready, saved, cameAlong, hideCameAlong: () => setCameAlong(false) };
}
