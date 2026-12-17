/**
 * What shoppers do, sent to Google Analytics 4 under its standard shop event names.
 * Nothing loads or leaves the page until NEXT_PUBLIC_GA_ID is set (components/general/Analytics.jsx).
 * Never pass a name, phone number, address or pincode to track().
 */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";

export function track(event, data = {}) {
  if (typeof window === "undefined") return;
  const log = (window.vvEvents = window.vvEvents || []); // the last events, to check by hand in the console
  log.push({ event, ...data });
  if (log.length > 50) log.shift();
  if (GA_ID && window.gtag) window.gtag("event", event, data);
}

/** A product as GA4 wants it. */
export const asItem = (p, { price, qty = 1, variant } = {}) => ({
  item_id: String(p.id),
  item_name: p.name,
  ...(p.category ? { item_category: p.category } : {}),
  ...(variant ? { item_variant: variant } : {}),
  price: Number(price ?? p.price) || 0,
  quantity: qty,
});

export function trackItems(event, items, extra = {}) {
  const value = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  track(event, { currency: "INR", value, items, ...extra });
}
