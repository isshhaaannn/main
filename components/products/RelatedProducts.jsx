import Link from 'next/link';
import ProductListCard from '@/components/products/ProductListCard';

/** Four more from the same section, as one row of the ruled table. */
export default function RelatedProducts({ category, products = [] }) {
  if (!products.length) return null;
  return (
    <section className="pdp-more-like" aria-labelledby="related-title">
      <h2 id="related-title" className="center-title">Grows well beside</h2>
      <div className="ruled" style={{ '--cols': 4 }}>
        {products.slice(0, 4).map((p, i) => <ProductListCard key={p.id} product={p} index={i} />)}
      </div>
      {category && (
        <p className="pdp-more-like__all">
          <Link prefetch={false} href={`/category/${String(category).toLowerCase().replace(/\s+/g, '-')}`} className="bracket">All {String(category).toLowerCase()}</Link>
        </p>
      )}
    </section>
  );
}
