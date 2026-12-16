'use client';

import { setOffers } from '@/lib/offers';
import { setPageTime } from '@/lib/useNow';

/** Gives browser components the offers the server loaded, and the time the page was made, before they render. */
export default function OffersSync({ offers, at, children }) {
  setOffers(offers);
  setPageTime(at);
  return children;
}
