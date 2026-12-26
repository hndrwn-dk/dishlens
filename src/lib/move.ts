import { Kitchen, parseKitchen } from './kitchen';

// Browsers keep settings apart for each address. The app moved, so the old address hands them over.
export const OLD_HOST = 'dishlens-one.vercel.app';
export const HOME = 'https://fridgegenie.tursinalabs.com';

const PREFIX = '#kitchen=';

function parseSaved(saved: string): Kitchen | null {
  try {
    const value: unknown = JSON.parse(saved);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? parseKitchen(value) : null;
  } catch {
    return null;
  }
}

/** The link to the new address, with the saved settings after the #. Browsers don't send that part to any server. */
export function newAddress(saved: string | null): string {
  const kitchen = parseSaved(saved ?? '');
  return `${HOME}/${kitchen ? PREFIX + encodeURIComponent(JSON.stringify(kitchen)) : ''}`;
}

/** The settings that came along in a link, or null. */
export function kitchenFrom(hash: string): Kitchen | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    return parseSaved(decodeURIComponent(hash.slice(PREFIX.length)));
  } catch {
    return null; // not a link of ours
  }
}
