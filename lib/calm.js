/**
 * Is the page being scrolled right now? One listener shared by the live models, so heavy work
 * (loading a model, drawing it) waits for the moments when a thumb is not moving the page.
 */
const fans = new Set();
let moving = false;
let timer = 0;

const stop = () => { moving = false; fans.forEach((f) => f(false)); };
const onScroll = () => {
  clearTimeout(timer);
  timer = setTimeout(stop, 160);
  if (!moving) { moving = true; fans.forEach((f) => f(true)); }
};

/** Calls fn(true) when scrolling starts and fn(false) when it has settled. Returns an unsubscribe. */
export function onMoving(fn) {
  if (!fans.size) addEventListener('scroll', onScroll, { passive: true });
  fans.add(fn);
  return () => {
    fans.delete(fn);
    if (!fans.size) { removeEventListener('scroll', onScroll); clearTimeout(timer); moving = false; }
  };
}

export const isMoving = () => moving;
export const isPhone = () => matchMedia('(pointer: coarse), (max-width: 800px)').matches;
