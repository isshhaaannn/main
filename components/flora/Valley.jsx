'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Specimen from './Specimen';
import AddToCart from './AddToCart';
import { createReel } from '@/lib/reel';
import '@/styles/flora/valley.scss';

const REELS = {
  wide: { dir: '/valley/wide', count: 119 },
  tall: { dir: '/valley/tall', count: 87 },
};
// the phone's status bar takes the colour of what is under it
const SKY = '#bcc4ba';
const PAPER = '#f2f0e9';
const tint = (c) => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);

function Sections({ categories }) {
  return (
    <>
      <h2>What grows here</h2>
      <ul>
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`}>
              <span>{c.name}</span>
              <small>{c.count}</small>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The landing: one rendered valley, crossed by scrolling. The camera starts in front of a
 * mossy trunk (the wordmark stands behind it), climbs over it and comes down in the
 * nursery bed, where the shop's sections are listed. The page then slides over as a sheet.
 *
 * Scroll position drives a few CSS variables and one canvas; React never re-renders on scroll.
 * Reduced motion: a still first frame, then the sections as an ordinary list.
 */
export default function Valley({ categories, hero, total }) {
  const root = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const narrow = matchMedia('(max-aspect-ratio: 4/5)');
    let reel = null;
    const pick = () => {
      reel?.stop();
      reel = createReel(canvas.current, { ...REELS[narrow.matches ? 'tall' : 'wide'], onFirst: () => el.classList.add('is-live') });
    };
    pick();
    narrow.addEventListener('change', pick);

    let frame = 0;
    let p = -1; // eased position
    let px = 0, py = 0, tx = 0, ty = 0; // pointer drift
    let visible = true;
    let last = 0;

    // each variable goes only to the parts that use it, and only when it changes
    const $ = (c) => [...el.querySelectorAll(c)];
    const marks = $('.valley__mark');
    const world = $('.valley__world');
    const users = {
      '--open': [...marks, ...$('.valley__open')],
      '--lift': $('.valley__open'),
      '--words': $('.valley__words'),
      '--words-y': $('.valley__words'),
      '--bed': $('.valley__bed, .valley__skip'),
      '--px': [...marks, ...world],
      '--py': [...marks, ...world],
    };
    const was = {};
    const set = (name, value) => {
      const v = value.toFixed(3);
      if (was[name] === v) return;
      was[name] = v;
      for (const n of users[name]) n.style.setProperty(name, v);
    };
    const pin = el.firstElementChild;
    const ground = el.querySelector('.valley__ground');

    let range = 1; // the scroll distance the scene is played over
    const finger = matchMedia('(any-pointer: coarse)').matches;
    const target = () => {
      const r = el.getBoundingClientRect();
      // the last screen of the section is spent under the sheet
      // (measured by the pinned screen: innerHeight jumps when a phone hides its address bar)
      range = Math.max(1, r.height - pin.offsetHeight * 2);
      return clamp(-r.top / range);
    };

    const paint = () => {
      const t = ramp(p, 0.02, 0.86);
      reel.seek(t);
      const open = smooth(ramp(p, 0.04, 0.24));
      const words = smooth(ramp(p, 0.3, 0.42)) * (1 - smooth(ramp(p, 0.54, 0.63)));
      const bed = smooth(ramp(p, 0.7, 0.82));
      set('--open', open);
      if (finger) set('--lift', Math.max(0, p) * range);
      set('--words', words);
      set('--words-y', ramp(p, 0.3, 0.63) * -2 + 1);
      set('--bed', bed);
      set('--px', px);
      set('--py', py);
      const scene = bed > 0.5 ? 'bed' : words > 0.5 ? 'words' : open < 0.5 ? 'open' : 'between';
      if (el.dataset.scene !== scene) el.dataset.scene = scene;
      const gone = open > 0.8 ? 'hidden' : '';
      if (marks[0].style.visibility !== gone) marks.forEach((m) => { m.style.visibility = gone; });
    };

    const touch = matchMedia('(pointer: coarse)').matches; // a finger already scrolls smoothly: follow it closely
    const tick = (now) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const goal = target();
      // the same easing at 60 and 120 frames a second
      p = p < 0 ? goal : p + (goal - p) * (1 - Math.exp(-dt * (touch ? 16 : 9)));
      const drift = 1 - Math.exp(-dt * 4.4);
      px += (tx - px) * drift;
      py += (ty - py) * drift;
      const still = Math.abs(goal - p) < 0.0004 && Math.abs(tx - px) < 0.002 && Math.abs(ty - py) < 0.002;
      if (still) p = goal;
      paint();
      if (!still && visible) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };
    const onPointer = (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
      wake();
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); });
    io.observe(el);
    // the header lies on the scene until the sheet reaches it
    let wasOver = null;
    let wasListed = null;
    const onScroll = () => {
      const sheet = el.getBoundingClientRect().bottom - pin.offsetHeight;
      // where the list scrolls with the page, the header turns solid before its dark ground arrives
      const over = sheet - ground.offsetHeight > 72;
      // the floating buttons wait until the list has passed them
      const listed = sheet > pin.offsetHeight * 0.55;
      if (listed !== wasListed) { wasListed = listed; document.documentElement.toggleAttribute('data-in-valley', listed); }
      if (over !== wasOver) {
        wasOver = over;
        document.documentElement.toggleAttribute('data-over-valley', over);
        tint(over ? SKY : PAPER);
      }
      wake();
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      reel?.stop();
      io.disconnect();
      cancelAnimationFrame(frame);
      narrow.removeEventListener('change', pick);
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      removeEventListener('pointermove', onPointer);
      document.documentElement.removeAttribute('data-over-valley');
      document.documentElement.removeAttribute('data-in-valley');
      tint(PAPER);
    };
  }, []);

  return (
    <section className="valley" ref={root} data-scene="open" aria-labelledby="valley-title">
      <div className="valley__pin">
        <p className="valley__mark" aria-hidden="true">vriksh</p>
        <div className="valley__world" aria-hidden="true">
          <picture>
            <source media="(max-aspect-ratio: 4/5)" srcSet="/valley/tall/000.avif" type="image/avif" />
            <source srcSet="/valley/wide/000.avif" type="image/avif" />
            <img className="valley__still" src="/valley/first.webp" alt="" fetchPriority="high" />
          </picture>
          <canvas className="valley__canvas" ref={canvas} />
        </div>
        <p className="valley__mark valley__mark--over" aria-hidden="true">vriksh</p>
        <div className="valley__foot" aria-hidden="true" />

        {/* as tall as the part of the screen that can be seen, so nothing ends behind a phone's address bar */}
        <div className="valley__screen">
        <div className="valley__open">
          <div className="valley__lead">
            <h1 id="valley-title">
              Living things,<br /> sent from Ranchi
              <span className="sr-only">. Vriksh Valley plant nursery</span>
            </h1>
            <div className="valley__actions">
              <Link href="/category/plants" className="bracket bracket--light">Shop plants</Link>
              <p>{total} plants, seeds and planters,<br /> delivered across India.</p>
            </div>
          </div>
          {hero && (
            <aside className="valley__card" aria-label="Featured plant">
              <div className="valley__card-text">
                <p className="valley__card-name">
                  <Link href={`/products/${hero.slug}`}>{hero.name} <ArrowUpRight size={18} strokeWidth={1.4} aria-hidden="true" /></Link>
                </p>
                <p>Low to bright light. Water only when the soil is dry.</p>
                <AddToCart product={hero} className="valley__card-add" />
              </div>
              <div className="valley__card-plant">
                <Specimen name="sansevieria" stillOnPhones label={`${hero.name} in a terracotta pot`} />
              </div>
            </aside>
          )}
        </div>

        <p className="valley__words">
          Every plant is checked by hand before it leaves the nursery
        </p>

        <nav className="valley__bed" aria-label="Shop by section"><Sections categories={categories} /></nav>

        <a className="valley__skip" href="#featured">Skip to the shop</a>
        </div>
      </div>

      {/* Touch screens: the same list as part of the page. It scrolls up over the scene, so no
          browser bar can hide a row for good. CSS shows this one or the pinned one, never both. */}
      <nav className="valley__ground" aria-label="Shop by section"><Sections categories={categories} /></nav>
    </section>
  );
}
