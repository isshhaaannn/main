'use client';
import { useEffect, useState } from 'react';
import { deliveryDates, estimateDelivery, isPincode } from '@/lib/delivery';

const KEY = 'vriksh_delivery';

/** The delivery details last typed here: { name, pincode, city, line, landmark }. This browser only. */
export const readDelivery = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};
export const saveDelivery = (changes) => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readDelivery(), ...changes })); } catch { /* storage blocked */ }
};
export const forgetDelivery = () => {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
};

const asked = new Map(); // pincode → promise, one question to the courier per visit
const ask = (pincode) => {
  if (!asked.has(pincode)) {
    const answer = fetch('/api/shipping/check-pincode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pincode }),
    }).then((r) => r.json()).then((r) => (r.success ? r.data : null)).catch(() => null);
    asked.set(pincode, answer);
    answer.then((d) => { if (!d) asked.delete(pincode); });
  }
  return asked.get(pincode);
};

/**
 * { dates, city, refused } for a pincode. The dates come from the shipping policy at once; the
 * courier is asked as well, and only its clear "no" counts as one.
 */
export function useDelivery(pincode) {
  const [answer, setAnswer] = useState({ pincode: null });
  useEffect(() => {
    if (!isPincode(pincode)) return undefined;
    let live = true;
    ask(pincode).then((data) => {
      if (live) setAnswer({ pincode, refused: data?.serviceable === false, city: String(data?.city || '').trim() });
    });
    return () => { live = false; };
  }, [pincode]);
  const estimate = estimateDelivery(pincode);
  const known = answer.pincode === pincode ? answer : {};
  return { dates: estimate ? deliveryDates(estimate) : '', refused: Boolean(known.refused), city: known.city || '' };
}
