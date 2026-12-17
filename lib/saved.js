'use client';
/**
 * Saved plants. Anyone can save; no account is needed. A visitor's list lives in this browser,
 * a signed-in customer's in their profile (`wishlist`), and signing in joins the two.
 */
import { useSyncExternalStore } from 'react';
import { track } from './track';

const KEY = 'vriksh_saved';
const LIMIT = 200;
const EMPTY = [];
let items = EMPTY;
let uid = null;
let started = false;
let session = 0;
let writing = Promise.resolve();
const listeners = new Set();

const readLocal = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((i) => i?.id) : [];
  } catch { return []; }
};
const writeLocal = (list) => {
  try { list ? localStorage.setItem(KEY, JSON.stringify(list)) : localStorage.removeItem(KEY); } catch { /* storage blocked: kept for this visit */ }
};
const set = (next) => { items = next; listeners.forEach((fn) => fn()); };
const join = (a, b) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))].slice(0, LIMIT);

const start = () => {
  if (started || typeof window === 'undefined') return;
  started = true;
  items = readLocal();
  // another tab saved something
  addEventListener('storage', (e) => { if (e.key === KEY && !uid) set(readLocal()); });
};

const subscribe = (fn) => {
  start();
  listeners.add(fn);
  fn();
  return () => listeners.delete(fn);
};

export const useSaved = () => useSyncExternalStore(subscribe, () => items, () => EMPTY);
export const useIsSaved = (id) => useSyncExternalStore(subscribe, () => items.some((i) => i.id === id), () => false);

const imageOf = (p) => {
  const img = p.images?.[0] ?? p.image;
  return typeof img === 'string' ? img : img?.url || img?.src || null;
};

/** Saves or removes a product. Returns true when it is now saved. Shown at once, stored after. */
export function toggleSaved(product) {
  start();
  const had = items.some((i) => i.id === product.id);
  const entry = { id: product.id, slug: product.slug || null, name: product.name || '', price: Number(product.price) || 0, image: imageOf(product) };
  set(had ? items.filter((i) => i.id !== product.id) : [entry, ...items].slice(0, LIMIT));
  if (!had) track('add_to_wishlist', { currency: 'INR', value: entry.price, items: [{ item_id: String(entry.id), item_name: entry.name, price: entry.price, quantity: 1 }] });
  if (!uid) writeLocal(items);
  else {
    const user = uid;
    // one at a time, each reading the stored list first, so two quick taps or two devices do not undo each other
    writing = writing.then(async () => {
      const api = await import('./services/userService');
      const { error } = had ? await api.removeWishlistItem(user, entry.id) : await api.addWishlistItem(user, entry);
      if (error) console.error('Saved list not stored:', error.message);
    }).catch((e) => console.error('Saved list not stored:', e.message));
  }
  return !had;
}

/** Called on every sign-in and sign-out (components/general/SavedSync.jsx). */
export async function setSavedUser(nextUid) {
  start();
  const mine = ++session;
  uid = null;
  if (!nextUid) { set(readLocal()); return; }
  const guest = readLocal();
  const api = await import('./services/userService');
  const { data, error } = await api.getWishlist(nextUid);
  if (mine !== session) return;
  if (error) { set(guest); return; } // could not read the profile: keep saving in this browser, overwrite nothing
  const remote = data || [];
  const merged = join(guest, remote);
  if (merged.length > remote.length) {
    const res = await api.updateProfile(nextUid, { wishlist: merged });
    if (mine !== session) return;
    if (res.error) { set(merged); return; }
  }
  const late = readLocal().filter((i) => !merged.some((m) => m.id === i.id)); // saved while the account was loading
  writeLocal(null);
  uid = nextUid;
  set(merged);
  late.forEach(toggleSaved);
}
