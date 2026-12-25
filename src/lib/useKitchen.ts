import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_KITCHEN, Kitchen, parseKitchen } from './kitchen';

const STORAGE_KEY = 'dishlens.kitchen.v1';

function read(saved: string | null): Kitchen {
  try {
    return parseKitchen(JSON.parse(saved ?? 'null'));
  } catch {
    return DEFAULT_KITCHEN;
  }
}

function load(): Kitchen {
  try {
    return read(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_KITCHEN; // storage is blocked
  }
}

/** The kitchen settings kept in this browser. Wait for `ready` before using them: until then they are only defaults. */
export function useKitchen() {
  const [kitchen, setState] = useState(DEFAULT_KITCHEN);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    setState(load());
    setReady(true);

    const followOtherTabs = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setState(read(event.newValue));
    };
    window.addEventListener('storage', followOtherTabs);
    return () => window.removeEventListener('storage', followOtherTabs);
  }, []);

  const setKitchen = useCallback((next: Kitchen) => {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, []);

  return { kitchen, setKitchen, ready, saved };
}
