import Image from 'next/image';
import Link from 'next/link';
import { Droplets, Sun, Thermometer, CloudDrizzle, Shovel, Scissors, Sprout, Leaf, Star, Truck, RotateCcw, PawPrint, PackageOpen, HandHeart, MessageCircle, Ruler } from 'lucide-react';
import { careHighlights, parseCareDetails } from '@/lib/productCare';
import { getReviews, getReviewSummary } from '@/lib/reviews';
import '@/styles/pdp.scss';
import { RETURN_RULE, RETURN_SHORT, COUNTRY_OF_ORIGIN } from '@/lib/policy';

const CARE_ICONS = {
  water: Droplets,
  light: Sun,
  temperature: Thermometer,
  humidity: CloudDrizzle,
  soil: Shovel,
  pruning: Scissors,
  feeding: Sprout,
};

const CELL_ICONS = {
  ...CARE_ICONS, care: Sprout, pet: PawPrint, petWarn: PawPrint, size: Ruler, delivery: Truck,
  arrival: PackageOpen, checked: HandHeart, help: MessageCircle,
};

// Long blocks of copy read as two-sentence paragraphs; no words are changed.
const toParagraphs = (text) =>
  text
    .split(/\n+/)
    .flatMap((block) => {
      const sentences = block.trim().split(/(?<=[.!?])\s+/);
      const out = [];
      for (let i = 0; i < sentences.length; i += 2) out.push(sentences.slice(i, i + 2).join(' '));
      return out;
    })
    .filter(Boolean);

/**
 * Everything below the buy box: description and care guide on the left,
 * specifications, box contents and delivery on the right, then reviews and (for
 * plants) the light guide. Server component; the full text is in the page.
 */
export default function ProductDetails({ product }) {
  if (!product) return null;

  const care = parseCareDetails(product.additionalDetails);
  const box = (product.whatsInTheBox || '').split(/[,|]/).map((s) => s.trim()).filter(Boolean);
  const subcats = (product.subcategories || []).filter((s) => s && s !== '-');
  const isPlant = String(product.category || '').toLowerCase() === 'plants';
  const reviews = getReviews(product.slug);
  const summary = getReviewSummary(product.slug);

  // The short blurb is often the first sentence of the long description: avoid repeating it.
  const blurb = (product.knowAboutProduct || '').trim();
  const longDesc = (product.description || '').trim();
  const aboutText = longDesc && blurb && longDesc.startsWith(blurb.slice(0, 60))
    ? [longDesc]
    : [blurb, longDesc].filter(Boolean);
  const [lead, ...more] = aboutText.flatMap(toParagraphs);

  const specs = [
    ['Category', product.category],
    ['Type', subcats.join(', ')],
    ['Pot size', (product.sizes || []).filter(Boolean).join(', ') || product.size],
    ['Colour', product.color],
    ['Maintenance', product.maintenanceLevel],
    ['Pets', product.petFriendly],
    ['Country of origin', COUNTRY_OF_ORIGIN],
  ].filter(([, v]) => v);

  // the ruled table: what this one needs, then what we do
  const facts = careHighlights(product);
  if (product.light && !facts.some((f) => f.key === 'light')) facts.unshift({ key: 'light', label: 'Light', value: product.light });
  const size = (product.sizes || []).filter(Boolean).join(', ') || product.size;
  const cells = [
    ...facts,
    size && { key: 'size', label: isPlant ? 'Pot' : 'Size', value: isPlant ? `Comes in a ${size}` : size },
    { key: 'delivery', label: 'Delivery', value: 'Free across India, in 3 to 10 business days' },
    { key: 'arrival', label: 'On arrival', value: RETURN_SHORT },
    { key: 'checked', label: 'Before it leaves', value: 'Handpicked and checked, in plastic-light packaging' },
    { key: 'help', label: 'Afterwards', value: 'Free plant-care help on WhatsApp' },
  ].filter(Boolean);
  // full rows only: the table never ends on a hole
  const shown = cells.slice(0, Math.max(3, Math.floor(cells.length / 3) * 3));

  return (
    <>
    <section className="pdp-know" aria-labelledby="pdp-know-title">
      <h2 id="pdp-know-title" className="center-title">{isPlant ? 'Living with it' : 'Good to know'}</h2>
      <ul className="ruled">
        {shown.map((c, i) => {
          const Icon = CELL_ICONS[c.key] || Leaf;
          return (
            <li key={c.key} className="fact reveal" style={{ '--reveal-delay': `${(i % 3) * 0.08}s` }}>
              <span className="ring" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <Icon size={44} strokeWidth={0.9} aria-hidden="true" />
              <h3>{c.label}</h3>
              <p>{c.value}</p>
            </li>
          );
        })}
      </ul>
    </section>
    <section className="pdp-details" aria-labelledby="pdp-details-title">
      <h2 id="pdp-details-title" className="center-title">
        The details
      </h2>

      <div className="pdp-details-grid">
        <div className="pdp-col">
          {lead && (
            <div className="pdp-card pdp-card--about">
              <h3>About this {isPlant ? 'plant' : 'product'}</h3>
              <p>{lead}</p>
              {more.length > 0 && (
                <details className="pdp-more">
                  <summary>Read full description</summary>
                  {more.map((text, i) => (
                    <p key={i}>{text}</p>
                  ))}
                </details>
              )}
            </div>
          )}

          {care.length > 0 && (
            <div className="pdp-card pdp-card--care">
              <h3>Care guide</h3>
              <ul className="pdp-care">
                {care.map((row, i) => {
                  const Icon = CARE_ICONS[row.key] || Leaf;
                  return (
                    <li key={i} className={row.label ? undefined : 'is-note'}>
                      <span className="pdp-care-icon"><Icon size={18} aria-hidden="true" /></span>
                      <div>
                        {row.label && <strong>{row.label}</strong>}
                        <span>{row.value}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="pdp-col">
          {specs.length > 0 && (
            <div className="pdp-card">
              <h3>Specifications</h3>
              <dl className="pdp-specs">
                {specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {box.length > 0 && (
            <div className="pdp-card">
              <h3>What&apos;s in the box</h3>
              <ul className="pdp-box">
                {box.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pdp-card">
            <h3>Delivery and returns</h3>
            <ul className="pdp-delivery">
              <li>
                <Truck size={18} aria-hidden="true" />
                <span>
                  Free shipping across India. Metro cities 3 to 4 business days, state capitals 4 to 5, other
                  cities 5 to 7, remote areas 7 to 10. <Link href="/shipping-policies">Shipping policy</Link>
                </span>
              </li>
              <li>
                <RotateCcw size={18} aria-hidden="true" />
                <span>
                  {RETURN_RULE} <Link href="/cancellation-refund">Returns policy</Link>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {summary && (
        <div className="pdp-reviews" id="reviews">
          <div className="pdp-reviews-head">
            <h3>What customers say</h3>
            <p className="pdp-reviews-score">
              <strong>{summary.average.toFixed(1)}</strong>
              <span className="pdp-stars" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={18} fill={n <= Math.round(summary.average) ? 'currentColor' : 'none'} />
                ))}
              </span>
              <span>{summary.count} {summary.count === 1 ? 'review' : 'reviews'}</span>
            </p>
          </div>
          <ul className="pdp-review-list">
            {reviews.map((r, i) => (
              <li key={i} className="pdp-review">
                <span className="pdp-stars" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={15} fill={n <= r.rating ? 'currentColor' : 'none'} aria-hidden="true" />
                  ))}
                </span>
                {r.text && <p>{r.text}</p>}
                <footer>
                  <strong>{r.name}</strong>
                  {r.source && <span className="pdp-review-source">{r.source} customer</span>}
                  {r.date && <time dateTime={r.date}>{new Date(r.date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</time>}
                </footer>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isPlant && (
        <figure className="pdp-light">
          <div className="pdp-light-img">
            <Image
              src="/sections/lightGuide.webp"
              alt="Illustrated room showing which plants suit direct, bright indirect, medium and low light"
              width={800}
              height={800}
              sizes="(max-width: 768px) 90vw, 420px"
            />
          </div>
          <figcaption>
            <h3>Find the right spot</h3>
            <p>
              Light is the biggest factor in how well a plant does. Match the light in your room to the
              plant&apos;s needs above: bright indirect light near a window, medium light a few steps back, low
              light in corners and hallways.
            </p>
          </figcaption>
        </figure>
      )}
    </section>
    </>
  );
}
