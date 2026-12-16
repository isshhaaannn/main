'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isMoving, isPhone, onMoving } from '@/lib/calm';
import '@/styles/flora/specimen.scss';

const SpecimenCanvas = dynamic(() => import('./SpecimenCanvas'), { ssr: false });

function canRender3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * A specimen in its plate: a still of the same model first (instant, and the fallback),
 * then the live model fades in over it once loaded. The model is only fetched when its plate
 * comes near the screen and the page is not being scrolled. `stillOnPhones` keeps the picture
 * on small screens, for plates too small there to be worth a live model.
 */
export default function Specimen({ name, label, variant = 'day', poster = true, stillOnPhones = false, ...rest }) {
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const host = useRef(null);
  useEffect(() => {
    if (stillOnPhones && matchMedia('(max-width: 800px)').matches) return;
    let near = false;
    let off = () => {};
    const go = () => {
      if (!near || isMoving()) return;
      off();
      io.disconnect();
      setLive(canRender3D());
    };
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; go(); }, { rootMargin: isPhone() ? '200px' : '900px' });
    off = onMoving((m) => { if (!m) go(); });
    io.observe(host.current);
    return () => { off(); io.disconnect(); };
  }, [stillOnPhones]);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div ref={host} className={`specimen specimen--${variant}${ready ? ' is-ready' : ''}`}>
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="specimen__poster" src={`/plates/${name}${variant === 'night' ? '-night' : ''}.webp`} alt={live ? '' : label} aria-hidden={live || undefined} />
      )}
      {live && <SpecimenCanvas src={`/3d/${name}.glb`} label={label} variant={variant} onReady={onReady} {...rest} />}
      {live && <p className="specimen__hint" aria-hidden="true">Drag to turn</p>}
    </div>
  );
}
