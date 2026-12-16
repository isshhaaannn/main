'use client';
import { useSyncExternalStore } from 'react';

// Pages are saved as static HTML, so an offer can start or end between the saved page and the
// visit. The first render in the browser uses the time the page was saved at, so it matches the
// HTML; React then renders once more with the real time. (A mismatch would make React throw the
// whole page away and build it again, which is a long freeze on a phone.)
let saved = 0;
const loaded = new Date();
let savedDate = loaded;

export function setPageTime(t) {
  if (t && t !== saved) { saved = t; savedDate = new Date(t); }
}

const never = () => () => {};
export const useNow = () => useSyncExternalStore(never, () => loaded, () => savedDate);
