/**
 * A scroll-scrubbed image sequence on a canvas, with transparency.
 *
 * Files are fetched coarse to fine (every 8th frame, then 4th, 2nd, all), so scrubbing
 * works after the first few and sharpens as the rest arrive. Only frames near the
 * playhead stay decoded; the others are kept as compressed blobs. At most three decode at
 * once, nearest to the playhead first and ahead of it before behind it.
 */
export function createReel(canvas, { dir, count, onFirst }) {
  const ctx = canvas.getContext('2d');
  const blobs = new Array(count).fill(null);
  const bitmaps = new Map();
  const decoding = new Set();
  const abort = new AbortController();
  const phone = matchMedia('(pointer: coarse), (max-width: 800px)').matches;
  const KEEP = phone ? 5 : 7;
  let way = 1; // the direction of travel
  let head = 0;
  let drawn = -1;
  let stopped = false;

  const lean = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '');
  const order = [];
  for (const step of lean ? [8, 4] : [8, 4, 2, 1]) {
    for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
    if (!order.includes(count - 1)) order.push(count - 1);
  }

  const nearest = (has) => {
    for (let d = 0; d < count; d++) {
      if (head - d >= 0 && has(head - d)) return head - d;
      if (head + d < count && has(head + d)) return head + d;
    }
    return -1;
  };

  // reading the size makes the browser lay the page out, so only when it can have changed
  const box = { w: 0, h: 0 };
  const measure = () => { box.w = canvas.clientWidth; box.h = canvas.clientHeight; };
  const sized = new ResizeObserver(() => { measure(); draw(); });
  sized.observe(canvas);

  const draw = () => {
    const i = nearest((k) => bitmaps.has(k));
    if (i < 0) return;
    // as many pixels as the screen has, but no more than the frame holds
    const b = bitmaps.get(i);
    if (!box.w) measure();
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, b.width / box.w));
    const w = Math.round(box.w * dpr);
    const h = Math.round(box.h * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawn = -1; }
    if (drawn === i) return;
    const k = Math.max(w / b.width, h / b.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(b, (w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k);
    if (drawn < 0) onFirst?.();
    drawn = i;
  };

  const decode = (i) => {
    if (!blobs[i] || bitmaps.has(i) || decoding.has(i)) return;
    decoding.add(i);
    createImageBitmap(blobs[i]).then((b) => {
      decoding.delete(i);
      if (stopped) return b.close();
      if (Math.abs(i - head) > KEEP && i !== nearest((k) => blobs[k])) b.close();
      else { bitmaps.set(i, b); draw(); }
      fill();
    }, () => { decoding.delete(i); blobs[i] = null; });
  };

  const fill = () => {
    const near = nearest((k) => blobs[k]);
    for (const [i, b] of bitmaps) if (Math.abs(i - head) > KEEP && i !== drawn && i !== near) { b.close(); bitmaps.delete(i); }
    const want = [near];
    for (let d = 1; d <= KEEP; d++) want.push(head + d * way);
    for (let d = 1; d <= KEEP; d++) want.push(head - d * way);
    for (const i of want) { if (decoding.size >= 3) break; decode(i); }
  };

  const worker = async () => {
    while (order.length && !stopped) {
      const i = order.shift();
      try {
        const r = await fetch(`${dir}/${String(i).padStart(3, '0')}.avif`, { signal: abort.signal, priority: i ? 'low' : 'high' });
        if (!r.ok) continue;
        blobs[i] = await r.blob();
        if (Math.abs(i - head) <= KEEP || bitmaps.size === 0) fill();
      } catch { if (stopped) return; }
    }
  };
  for (let n = 0; n < 5; n++) worker();

  return {
    seek(t) {
      const next = Math.round(t * (count - 1));
      if (next !== head) { way = next > head ? 1 : -1; head = next; fill(); }
      draw();
    },
    stop() {
      stopped = true;
      abort.abort();
      sized.disconnect();
      bitmaps.forEach((b) => b.close());
      bitmaps.clear();
    },
  };
}
