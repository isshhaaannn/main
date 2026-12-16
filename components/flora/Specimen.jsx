'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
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
 * then the live model fades in over it once loaded.
 */
export default function Specimen({ name, label, variant = 'day', poster = true, ...rest }) {
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { setLive(canRender3D()); }, []);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className={`specimen specimen--${variant}${ready ? ' is-ready' : ''}`}>
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="specimen__poster" src={`/plates/${name}${variant === 'night' ? '-night' : ''}.webp`} alt={live ? '' : label} aria-hidden={live || undefined} />
      )}
      {live && <SpecimenCanvas src={`/3d/${name}.glb`} label={label} variant={variant} onReady={onReady} {...rest} />}
      {live && <p className="specimen__hint" aria-hidden="true">Drag to turn</p>}
    </div>
  );
}
