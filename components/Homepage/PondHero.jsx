'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Droplets, Leaf, TreeDeciduous } from 'lucide-react';
import { Counter } from '@/components/Homepage/ImpactCounter';
import LilyPad from '@/components/Homepage/LilyPad';
import '@/styles/pondHero.scss';

/**
 * Pond hero: hover-reactive water with floating lily pads behind the headline.
 * The CSS gradient is the fallback; the WebGL water (lib/pond.js) fades in over
 * it after the page has loaded.
 */

// x, y: centre as % of the hero. w: box width in px at a 1440px screen.
// m: [x, y, w] below 1024px; pads without it are hidden there.
const PADS = [
  { x: 10, y: 27, w: 230, turn: 25, m: [1, 9, 130], beads: true },
  { x: 20, y: 52, w: 120, turn: 160, light: '#6aa84f', dark: '#357a3c' },
  { x: 8, y: 80, w: 340, turn: -50, flower: true, m: [24, 98, 170] }, // clear of the WhatsApp button
  { x: 90, y: 19, w: 160, turn: 215, light: '#4c8f45', dark: '#235a32', m: [100, 14, 100] },
  { x: 87, y: 55, w: 270, turn: 105, flower: true },
  { x: 79, y: 87, w: 180, turn: -15, beads: true, m: [93, 94, 150] },
  { x: 25, y: 94, w: 110, turn: 70, light: '#4c8f45', dark: '#235a32' },
];

export default function PondHero() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    let destroy;
    let cancelled = false;

    const start = async () => {
      const { createPond } = await import('@/lib/pond');
      if (!cancelled) destroy = createPond(rootRef.current, canvasRef.current);
    };

    // compiling the water shader can hitch a frame: wait until the intro is over
    const afterIntro = () => {
      if (document.documentElement.hasAttribute('data-initial-loader')) {
        window.addEventListener('vv:intro-done', start, { once: true });
      } else start();
    };

    if (document.readyState === 'complete') afterIntro();
    else window.addEventListener('load', afterIntro, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener('load', afterIntro);
      window.removeEventListener('vv:intro-done', start);
      destroy?.();
    };
  }, []);

  return (
    <div className="pondHero" ref={rootRef}>
      <canvas className="pondWater" ref={canvasRef} aria-hidden="true" />

      <div className="pondPads" aria-hidden="true">
        {PADS.map(({ x, y, w, m, ...pad }, i) => (
          <div
            key={i}
            data-pad
            className={`pondPad${m ? '' : ' pondPad--wide'}`}
            style={{
              '--x': `${x}%`,
              '--y': `${y}%`,
              '--w': w,
              ...(m ? { '--mx': `${m[0]}%`, '--my': `${m[1]}%`, '--mw': m[2] } : {}),
            }}
          >
            <LilyPad id={i} {...pad} />
          </div>
        ))}
      </div>

      <div className="pondContent">
        <div className="pondFade" style={{ '--d': '0.05s' }}>
          <Link href="/where-nature-meets-nurture" className="badge">
            🌿 Where Nature Meets Nurture
          </Link>
        </div>
        <h1 className="heroTitle pondFade" style={{ '--d': '0.15s' }}>
          Plants that make a <span className="heroAccent">home breathe.</span>
        </h1>
        <p className="heroSubtitle pondFade" style={{ '--d': '0.3s' }}>
          Handpicked greens and artisanal planters, delivered with care.
        </p>
        <div className="ctaButtons pondFade" style={{ '--d': '0.4s' }}>
          <Link href="/products" className="ctaButton">Shop plants</Link>
          <Link href="/plant-doctor" className="ctaButtonSecondary">Find your plant</Link>
        </div>
        <aside className="pondImpact pondFade" style={{ '--d': '0.45s' }} id="impact" aria-label="Our impact">
          <p className="pondImpactTitle">Our impact</p>
          <ul>
            <li>
              <span className="pondImpactIcon"><Droplets size={20} aria-hidden="true" /></span>
              <span className="pondImpactValue"><Counter value={500} /><small>L</small></span>
              <span className="pondImpactLabel">water saved</span>
            </li>
            <li>
              <span className="pondImpactIcon"><Leaf size={20} aria-hidden="true" /></span>
              <span className="pondImpactValue"><Counter value={10} /><small>kg</small></span>
              <span className="pondImpactLabel">waste composted</span>
            </li>
            <li>
              <span className="pondImpactIcon"><TreeDeciduous size={20} aria-hidden="true" /></span>
              <span className="pondImpactValue"><Counter value={1000} /><small>+</small></span>
              <span className="pondImpactLabel">trees planted</span>
            </li>
          </ul>
        </aside>
        <div className="features pondFade" style={{ '--d': '0.5s' }}>
          <div className="feature">Healthy Plants</div>
          <div className="feature">Eco Packaging</div>
          <div className="feature">Expert Support</div>
        </div>
      </div>
    </div>
  );
}
