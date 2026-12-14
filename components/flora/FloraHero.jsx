'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Specimen from './Specimen';
import AddToCart from './AddToCart';
import '@/styles/flora/hero.scss';

const WHATSAPP = 'https://wa.me/919204745612?text=' + encodeURIComponent('Hi Vriksh Valley, I would like to order a plant.');

// What the plate shows for each contents entry: the live model and its caption.
const PLATES = {
  plants: {
    model: 'sansevieria',
    latin: 'Sansevieria trifasciata',
    callouts: [
      { at: [0.07, 0.66, 0.05], label: 'Light', value: 'Low to bright, indirect' },
      { at: [-0.08, 0.4, 0.06], label: 'Water', value: 'Only when the soil is dry' },
      { at: [0.1, 0.24, 0.1], label: 'Air', value: 'Easy with dry indoor air', side: 'right' },
    ],
  },
  seeds: { model: 'seed-packet', latin: 'Semina', callouts: [] },
  planters: { model: 'terracotta', latin: 'Vasa fictilia', callouts: [] },
  'plant-care': { model: 'watering-can', latin: 'Cura plantarum', callouts: [] },
  decor: { model: 'monstera', latin: 'Monstera deliciosa', callouts: [] },
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/**
 * The title page of the flora: the name across the full width, Plate I holding the live
 * snake plant, and the contents. Pointing at a contents entry puts that section's
 * specimen in the plate.
 */
export default function FloraHero({ categories, hero, heroCard, total }) {
  const [active, setActive] = useState('plants');
  const plate = PLATES[active] || PLATES.plants;
  const activeCat = categories.find((c) => c.slug === active) || categories[0];
  const isHeroPlate = active === 'plants';

  useEffect(() => {
    // fetch the other specimens once the page is idle, so a hover swaps instantly
    const go = () => import('./SpecimenCanvas').then((m) => m.preloadSpecimens(Object.values(PLATES).map((p) => p.model)));
    const id = 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1500);
    return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  return (
    <section className="flora-hero" aria-labelledby="flora-title">
      <h1 id="flora-title" className="flora-hero__title">
        Vriksh Valley
      </h1>

      <div className="flora-hero__body">
        <div className="flora-hero__intro">
          <p className="flora-hero__lede">
            Every plant here is grown and checked at our nursery before it leaves us, packed in eco packaging, and
            looked after once it reaches you.
          </p>
          <div className="flora-hero__actions">
            <Link href="/category/plants" className="flora-btn flora-btn--solid">
              Shop plants
            </Link>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="flora-btn">
              Order on WhatsApp
            </a>
          </div>

          <nav className="flora-contents" aria-label="Shop by section">
            <h2 className="flora-contents__title">Contents</h2>
            <ol>
              {categories.map((c, i) => (
                <li key={c.slug}>
                  <Link
                    href={`/category/${c.slug}`}
                    className={`flora-contents__item${active === c.slug ? ' is-active' : ''}`}
                    onMouseEnter={() => PLATES[c.slug] && setActive(c.slug)}
                    onFocus={() => PLATES[c.slug] && setActive(c.slug)}
                  >
                    <span className="flora-contents__no">{ROMAN[i]}</span>
                    <span className="flora-contents__name">{c.name}</span>
                    <span className="flora-contents__leader" aria-hidden="true" />
                    <span className="flora-contents__count">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <figure className="flora-plate">
          <div className="flora-plate__head" aria-hidden="true">
            <span>Pl. {ROMAN[Math.max(0, categories.findIndex((c) => c.slug === active))]}</span>
            <span>{activeCat?.name}</span>
          </div>
          <div className="flora-plate__frame">
            <Specimen
              key="hero"
              name={plate.model}
              label={isHeroPlate ? `${hero?.name || 'Snake plant'} in a terracotta pot` : `${activeCat?.name}`}
              callouts={plate.callouts}
            />
          </div>
          <figcaption className="flora-plate__caption">
            <span className="flora-plate__latin">{plate.latin}</span>
            {isHeroPlate && hero ? (
              <>
                <span className="flora-plate__name">{hero.name}</span>
                <span className="flora-plate__price" data-price>
                  ₹{hero.price}
                </span>
                <span className="flora-plate__actions">
                  <Link href={`/products/${hero.slug}`} className="flora-plate__link">
                    See this plant <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                  <AddToCart product={heroCard} className="flora-btn flora-btn--solid flora-btn--small" />
                </span>
              </>
            ) : (
              <>
                <span className="flora-plate__name">{activeCat?.name}</span>
                <span className="flora-plate__price">{activeCat?.count} in the catalogue</span>
                <Link href={`/category/${activeCat?.slug}`} className="flora-plate__link">
                  Open the section <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </>
            )}
          </figcaption>
        </figure>
      </div>
      <div className="flora-hero__running">
        <p>Plants, seeds, planters and care, grown and packed at our nursery in Dungra, Ranchi.</p>
        <p className="flora-hero__count">A catalogue of {total} plates</p>
      </div>
    </section>
  );
}
