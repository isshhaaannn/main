'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Instrument_Serif } from 'next/font/google';
import { ArrowRight, Leaf, RotateCcw, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import LilyPad from '@/components/Homepage/LilyPad';
import '@/styles/pondHero.scss';

const serif = Instrument_Serif({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], display: 'swap' });

/**
 * Pond hero: headline, calls to action, the shop's promises and its collections,
 * floating over hover-reactive water with lily pads in the margins. The CSS
 * gradient is the fallback; the WebGL water (lib/pond.js) fades in over it.
 */

// x, y: centre as % of the hero. w: box width in px at a 1440px screen.
// m: [x, y, w] below 1024px; pads without it are hidden there.
// They stay in the side margins so they never sit under the copy.
const PADS = [
  { x: 7, y: 21, w: 210, turn: 25, m: [0, 2, 90], beads: true },
  { x: 7, y: 76, w: 260, turn: -50, flower: true, m: [2, 99, 120] },
  { x: 93, y: 15, w: 150, turn: 215, light: '#4c8f45', dark: '#235a32', m: [101, 2, 80] },
  { x: 94, y: 49, w: 230, turn: 105, flower: true },
  { x: 91, y: 87, w: 160, turn: -15, beads: true, m: [99, 98, 120] },
];

const PROMISES = [
  { icon: Truck, title: 'Free shipping', text: 'Across India' },
  { icon: RotateCcw, title: 'Arrives damaged?', text: 'Report it in 48 hours' },
  { icon: ShieldCheck, title: 'Healthy plants', text: 'Checked before dispatch' },
  { icon: Leaf, title: 'Eco packaging', text: 'Sustainable planters' },
];

const COLLECTIONS = [
  { name: 'Indoor Plants', href: '/category/plants/indoor-plants', image: 'indoor' },
  { name: 'Succulents', href: '/category/plants/succulents', image: 'succulents' },
  { name: 'Planters', href: '/category/planters', image: 'planters' },
  { name: 'Plant Care', href: '/category/plant-care', image: 'care' },
  { name: 'Home Decor', href: '/category/decor', image: 'decor' },
  { name: 'Seeds', href: '/category/seeds', image: 'seeds' },
  { name: 'Accessories', href: '/category/accessories', image: 'accessories' },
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
        <h1 className={`heroTitle pondFade ${serif.className}`} style={{ '--d': '0.05s' }}>
          <span className="heroLine">Bring Nature Home,</span>{' '}
          <em className="heroAccent">Your Way.</em>
        </h1>
        <p className="heroSubtitle pondFade" style={{ '--d': '0.15s' }}>
          A curated experience for plant lovers: discover, shop and care for plants,
          planters and home greens, all in one place.
        </p>
        <div className="heroActions pondFade" style={{ '--d': '0.25s' }}>
          <Link prefetch={false} href="/products" className="heroButton heroButton--primary">
            Shop Now <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="#featured" className="heroButton">
            <Sparkles size={18} aria-hidden="true" /> Get Personalised Picks
          </Link>
        </div>

        <ul className="heroPromises pondFade" style={{ '--d': '0.35s' }}>
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon size={24} strokeWidth={1.6} aria-hidden="true" />
              <span>
                <strong>{title}</strong>
                <span>{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <nav className="heroCollections pondFade" style={{ '--d': '0.45s' }} aria-labelledby="hero-collections">
          <h2 id="hero-collections">Explore our collections</h2>
          <ul>
            {COLLECTIONS.map(({ name, href, image }) => (
              <li key={name}>
                <Link prefetch={false} href={href}>
                  <img src={`/hero/tiles/${image}.webp`} alt="" width={224} height={224} decoding="async" />
                  <span>{name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
