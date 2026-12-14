'use client';
import Specimen from './Specimen';
import '@/styles/flora/listing.scss';

// which Blender specimen stands in each category's plate
const SPECIMENS = {
  plants: { name: 'sansevieria', label: 'A snake plant in a terracotta pot', no: 'I', latin: 'Sansevieria trifasciata', line: 'Grown at our nursery in Dungra, checked leaf by leaf before it is packed.' },
  seeds: { name: 'seed-packet', label: 'A paper seed packet', no: 'II', latin: 'Semina', line: 'Seeds for herbs, flowers, vegetables and microgreens, packed in paper.' },
  planters: { name: 'terracotta', label: 'A terracotta planter', no: 'III', latin: 'Terra cotta', line: 'Clay, ceramic and plastic pots, sized for the plants we grow.' },
  'plant-care': { name: 'watering-can', label: 'A brass watering can', no: 'IV', latin: 'Cultura', line: 'Soil, feed and tools for keeping a plant well after it arrives.' },
  decor: { name: 'monstera', label: 'A monstera in a pot', no: 'V', latin: 'Monstera deliciosa', line: 'Stands, hangers and pieces for the corner the plant lives in.' },
  accessories: { name: 'watering-can', label: 'A brass watering can', no: 'VI', latin: 'Instrumenta', line: 'The small things a shelf of plants needs.' },
};

/**
 * Listing header as a catalogue plate: title and count on the left,
 * the category's specimen (live 3D, Blender render as fallback) on the right.
 */
export default function PlateHeader({ title, description, count, category, kicker, children }) {
  const specimen = category ? SPECIMENS[category] : null;
  return (
    <header className={`plate-header${specimen ? ' has-specimen' : ''}`}>
      <div className="plate-header__text">
        <h1>{title}</h1>
        {kicker && <p className="plate-header__from">{kicker}</p>}
        {(specimen?.line || description) && <p className="plate-header__desc">{specimen?.line || description}</p>}
        {typeof count === 'number' && (
          <p className="plate-header__count tabular">
            {count} {count === 1 ? 'plate' : 'plates'} in this section
          </p>
        )}
        {children}
      </div>
      {specimen && (
        <figure className="plate-header__figure">
          <p className="plate-header__plate-head" aria-hidden="true"><span>Pl. {specimen.no}</span><span>{title}</span></p>
          <div className="plate-header__frame">
            <Specimen name={specimen.name} label={specimen.label} />
          </div>
          <figcaption className="plate-header__plate-caption"><span>{specimen.latin}</span><span>Drag to turn</span></figcaption>
        </figure>
      )}
    </header>
  );
}
