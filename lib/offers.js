/**
 * Store offers. SWITCHED OFF.
 *
 * These offers never lowered a price: customers paid the catalogue price while the site showed a
 * "% OFF" badge, a countdown and a higher crossed-out price worked out from it. That is a false
 * discount, so nothing of it is shown. Offers saved at /admin/offers stay hidden too.
 *
 * Before turning this on, make the discount real: `price` in priceWithOffer() must come down,
 * and lib/payments/pricing.js must charge that same lower price.
 */
export const OFFERS_LIVE = false;

// Kept as a starting list for the admin page. Dates are India time (+05:30); `cycleDays` repeats an offer.
export const OFFERS = [
  {
    id: "featured-favourites",
    title: "Featured Favourites",
    tagline: "Our most-loved plants, at their best price this season.",
    discountPercent: 15,
    badge: "15% OFF",
    match: { featured: true },
    href: "/offers#featured-favourites",
    startsAt: "2026-11-24T00:00:00+05:30",
    endsAt: "2026-12-01T23:59:59+05:30",
    cycleDays: 21,
  },
  {
    id: "premium-picks",
    title: "Premium Picks",
    tagline: "Statement plants and planters from ₹500, now 10% off.",
    discountPercent: 10,
    badge: "10% OFF",
    match: { minPrice: 500 },
    href: "/offers#premium-picks",
    startsAt: "2026-11-24T00:00:00+05:30",
    endsAt: "2026-12-07T23:59:59+05:30",
    cycleDays: 28,
  },
  {
    id: "seed-starter",
    title: "Seed Starter Sale",
    tagline: "Grow your own herbs, greens and flowers. 20% off all seeds.",
    discountPercent: 20,
    badge: "20% OFF",
    match: { category: "Seeds" },
    href: "/offers#seed-starter",
    startsAt: "2026-11-24T00:00:00+05:30",
    endsAt: "2026-12-14T23:59:59+05:30",
    cycleDays: 30,
  },
  {
    id: "planter-week",
    title: "Planter Week",
    tagline: "Give your plants a better home. 12% off every planter.",
    discountPercent: 12,
    badge: "12% OFF",
    match: { category: "Planters" },
    href: "/offers#planter-week",
    startsAt: "2026-11-24T00:00:00+05:30",
    endsAt: "2026-12-04T23:59:59+05:30",
    cycleDays: 24,
  },
];

// The list in use: the saved one once loaded (lib/server/offersStore.js on the
// server, components/general/OffersSync.jsx in the browser), else the list above.
let current = OFFERS;
export function setOffers(list) {
  current = Array.isArray(list) ? list : OFFERS;
}

const basePriceOf = (product) => {
  const p = Number(product?.price ?? product?.variants?.[0]?.price);
  return Number.isFinite(p) ? p : 0;
};

/** The occurrence of an offer that is current (or next up), shifting repeating offers forward. */
export function resolveOffer(offer, now = new Date()) {
  if (!offer.cycleDays) return offer;
  const start = new Date(offer.startsAt).getTime();
  const end = new Date(offer.endsAt).getTime();
  const cycle = offer.cycleDays * 86_400_000;
  if (now.getTime() < start || cycle < end - start) return offer;
  const k = Math.floor((now.getTime() - start) / cycle);
  return { ...offer, startsAt: new Date(start + k * cycle).toISOString(), endsAt: new Date(end + k * cycle).toISOString() };
}

export function isOfferActive(offer, now = new Date()) {
  const o = resolveOffer(offer, now);
  const start = o.startsAt ? new Date(o.startsAt) : null;
  return (!start || now >= start) && now < new Date(o.endsAt);
}

export function getActiveOffers(now = new Date()) {
  if (!OFFERS_LIVE) return [];
  return current.filter((o) => isOfferActive(o, now))
    .map((o) => resolveOffer(o, now))
    .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt));
}

export function getOfferById(id) {
  const o = current.find((x) => x.id === id);
  return o ? resolveOffer(o) : null;
}

export function offerMatchesProduct(offer, product, unitPrice) {
  if (!product || product.priceOnCustomization) return false;
  const m = offer.match || {};
  if (m.featured && !product.featured) return false;
  if (m.category && String(product.category || "").toLowerCase() !== m.category.toLowerCase()) return false;
  const priceToCheck = Number.isFinite(Number(unitPrice)) ? Number(unitPrice) : basePriceOf(product);
  if (m.minPrice && priceToCheck < m.minPrice) return false;
  if (m.slugs && !m.slugs.includes(product.slug)) return false;
  return true;
}

/** The best active offer for a product, or null. */
export function getOfferForProduct(product, now = new Date(), unitPrice) {
  let best = null;
  for (const offer of getActiveOffers(now)) {
    if (offerMatchesProduct(offer, product, unitPrice) && (!best || offer.discountPercent > best.discountPercent)) {
      best = offer;
    }
  }
  return best;
}

/** { price, regularPrice, offer }. `price` is what the customer pays; `regularPrice` is the real catalogue price. */
export function priceWithOffer(product, cataloguePrice = basePriceOf(product), now = new Date()) {
  const p = Number(cataloguePrice) || 0;
  return { price: p, regularPrice: p, offer: getOfferForProduct(product, now, p) };
}
