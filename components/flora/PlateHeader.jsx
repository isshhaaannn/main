'use client';
import Specimen from './Specimen';
import Spread from './Spread';
import '@/styles/flora/listing.scss';

// which live model stands in the middle of each category's title
const SPECIMENS = {
  plants: { name: 'sansevieria', label: 'A snake plant in a terracotta pot', line: 'Checked leaf by leaf at our nursery in Dungra before it is packed.' },
  seeds: { name: 'seed-packet', label: 'A paper seed packet', line: 'Seeds for herbs, flowers, vegetables and microgreens.' },
  planters: { name: 'terracotta', label: 'A terracotta planter', line: 'Clay, ceramic and plastic pots, sized for the plants we sell.' },
  'plant-care': { name: 'watering-can', label: 'A brass watering can', line: 'Soil, feed and tools for keeping a plant well after it arrives.' },
  decor: { name: 'monstera', label: 'A monstera in a pot', line: 'Stands, hangers and pieces for the corner the plant lives in.' },
  accessories: { name: 'watering-can', label: 'A brass watering can', line: 'The small things a shelf of plants needs.' },
};

/**
 * Listing title across the full width. A category has its specimen standing between the two
 * halves of the line (the name and the count, or the two words of the name).
 */
export default function PlateHeader({ title, description, count, category, kicker, children }) {
  const specimen = category ? SPECIMENS[category] : null;
  const oneWord = !String(title).trim().includes(' ');
  const hasCount = typeof count === 'number' && count > 0;
  return (
    <header className={`plate-header${specimen ? ' has-specimen' : ''}`}>
      <div className="plate-header__title">
        {/* the count completes a one-word title; it is spoken once, in the line below */}
        {oneWord && hasCount ? (
          <>
            <Spread text={title} right={count} aria-label={title} />
          </>
        ) : (
          <Spread text={title} />
        )}
        {specimen && (
          <div className="plate-header__specimen">
            <Specimen name={specimen.name} label={specimen.label} />
          </div>
        )}
      </div>
      <div className="plate-header__line">
        {kicker ? <p>{kicker}</p> : <p>{specimen?.line || description}</p>}
        {hasCount && <p className="tabular">{count} {count === 1 ? 'product' : 'products'}</p>}
      </div>
      {children}
    </header>
  );
}
