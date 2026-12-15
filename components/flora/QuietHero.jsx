'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { breadcrumbData, jsonLd } from '@/lib/jsonLd';

const STILLS = {
  anthurium: { src: '/stills/kokedama.webp', alt: 'An anthurium growing from a ball of moss' },
  calathea: { src: '/stills/calathea.webp', alt: 'A calathea growing from a ball of moss' },
  stone: { src: '/stills/stone.webp', alt: 'Three mossy stones with a fern on top' },
};
const slug = (t) => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Opening of every page that is not the shop: the name on the left, one still on the right,
 * and an index of the page's own headings. It stays pinned while the page slides over it.
 *
 * `index` false hides the list; an array of { label, href } replaces the headings.
 */
export default function QuietHero({ title, subtitle, still = 'stone', trail, index = true, children }) {
  const [entries, setEntries] = useState(Array.isArray(index) ? index : []);
  const pic = STILLS[still];
  const crumbs = [...(trail || []), { label: title }];

  useEffect(() => {
    if (index !== true) return;
    const seen = new Set();
    const list = [...document.querySelectorAll('.quiet-body h2')].map((h) => {
      const label = h.textContent.trim();
      let id = h.id || slug(label);
      while (seen.has(id)) id += '-2';
      seen.add(id);
      h.id = id;
      return { label, href: `#${id}` };
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the headings exist only once the page is on screen
    setEntries(list.length > 2 ? list : []);
  }, [index]);

  return (
    <header className="quiet-hero">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbData(crumbs)) }} />
      <div className="quiet-hero__text">
        <nav className="quiet-hero__crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {(trail || []).map((c) => <Link key={c.href} prefetch={false} href={c.href}>{c.label}</Link>)}
        </nav>
        <h1>{title}</h1>
        {subtitle && <p className="quiet-hero__sub">{subtitle}</p>}
        {children}
        {entries.length > 0 && (
          <nav className="quiet-hero__index" aria-label="On this page">
            <ol>
              {entries.map((e) => <li key={e.href}><a href={e.href}>{e.label}</a></li>)}
            </ol>
          </nav>
        )}
      </div>
      <div className="quiet-hero__still">
        <Image src={pic.src} alt={pic.alt} width={1100} height={1375} priority sizes="(max-width: 800px) 100vw, 50vw" />
      </div>
    </header>
  );
}
