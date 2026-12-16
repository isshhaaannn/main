'use client';
import Specimen from './Specimen';
import Spread, { halve } from './Spread';
import { categoryModel } from '@/lib/categoryModels';
import { titleWidth } from '@/lib/caslon';
import sizes from '@/lib/specimens.json';
import '@/styles/flora/listing.scss';

/**
 * Listing title across the full width. A category has its own live model standing between the
 * two halves of the line (the name and the count, or the two halves of the name).
 *
 * The stylesheet works out the fit from four numbers: the widths of the halves in em
 * (--a, --b) and how wide the model is beside the letters as a share of its height (--low).
 * Pots and tools therefore never cover a letter; only leaves above the letters reach over them.
 */
export default function PlateHeader({ title, description, count, category, subcategory, kicker, children }) {
  const model = category ? categoryModel(category, subcategory) : null;
  const oneWord = !String(title).trim().includes(' ');
  const hasCount = typeof count === 'number' && count > 0;
  const line = kicker || model?.line || description;

  if (!model) {
    return (
      <header className="plate-header">
        <div className="plate-header__title">
          {oneWord && hasCount ? <Spread text={title} right={count} aria-label={title} /> : <Spread text={title} />}
        </div>
        <Line line={line} count={hasCount ? count : 0} />
        {children}
      </header>
    );
  }

  // the count completes a one-word title; it is spoken once, in the line below
  const halves = halve(title, oneWord && hasCount ? count : undefined);
  const [a, b = 0] = halves.map(titleWidth);
  const longest = Math.max(a, b);
  const style = { '--a': a.toFixed(3), '--b': b.toFixed(3), '--longest': longest.toFixed(3), '--low': sizes[model.name]?.low ?? 0.5 };
  return (
    <header className="plate-header has-specimen">
      <div className="plate-header__title">
        <div className={`plate-header__stage${longest > 2.7 ? ' is-long' : ''}`} style={style}>
          <h1 className="spread" aria-label={title}>
            {halves.map((h, i) => <span key={i}>{h}</span>)}
          </h1>
          <div className="plate-header__specimen">
            <Specimen key={model.name} name={model.name} label={model.label} />
          </div>
        </div>
      </div>
      <Line line={line} count={hasCount ? count : 0} />
      {children}
    </header>
  );
}

function Line({ line, count }) {
  return (
    <div className="plate-header__line">
      <p>{line}</p>
      {count > 0 && <p className="tabular">{count} {count === 1 ? 'product' : 'products'}</p>}
    </div>
  );
}
