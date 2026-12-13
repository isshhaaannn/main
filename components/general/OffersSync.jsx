'use client';

import { setOffers } from '@/lib/offers';

/** Gives browser components the offers the server loaded, before they render. */
export default function OffersSync({ offers, children }) {
  setOffers(offers);
  return children;
}
