'use client';

import { useEffect, useRef, useState } from 'react';
import ProductListCard from '@/components/products/ProductListCard';
import { PAGE_SIZE } from '@/lib/catalogue';

export { PAGE_SIZE };
const STEP = 6; // two rows on desktop, three on phones
const FIRST = 12; // drawn straight away, including by the server

/**
 * The cards of one listing page. Rows are added as the shopper scrolls towards
 * them, and the page numbers appear once the last row is in.
 */
export default function ProductGrid({ products, viewMode = 'grid', page = 1, totalPages = 1, onPageChange }) {
  const [shown, setShown] = useState(FIRST);
  const [list, setList] = useState(products);
  const sentinel = useRef(null);

  // a different set of products starts again from the top rows; a fresh copy of the same one does not
  if (list !== products) {
    setList(products);
    if (list.length !== products.length || list.some((p, i) => p.id !== products[i].id)) setShown(FIRST);
  }

  const complete = shown >= products.length;

  useEffect(() => {
    if (complete) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setShown((n) => n + STEP);
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [shown, complete]);

  return (
    <>
      <div className={`products-grid ${viewMode}`}>
        {products.slice(0, shown).map((product, i) => (
          <ProductListCard key={product.id} product={product} viewMode={viewMode} eager={i < 3} index={(page - 1) * PAGE_SIZE + i} />
        ))}
      </div>

      {!complete && <div ref={sentinel} className="grid-sentinel" aria-hidden="true" />}
      {complete && totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />}
    </>
  );
}

function Pagination({ page, totalPages, onChange }) {
  const go = (next) => {
    onChange(next);
    // back to the first row of the new page, under the sticky header
    document.querySelector('.main-products-container')?.scrollIntoView({ behavior: 'instant' });
  };

  return (
    <nav className="pagination" aria-label="Pages">
      <button type="button" className="pagination-button" onClick={() => go(page - 1)} disabled={page === 1}>
        ‹ Previous
      </button>

      <div className="page-numbers">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
          if (n === 1 || n === totalPages || Math.abs(n - page) <= 1) {
            return (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                className={page === n ? 'active' : ''}
                aria-current={page === n ? 'page' : undefined}
                aria-label={`Page ${n}`}
              >
                {n}
              </button>
            );
          }
          return Math.abs(n - page) === 2 ? <span key={n}>...</span> : null;
        })}
      </div>

      <button type="button" className="pagination-button" onClick={() => go(page + 1)} disabled={page === totalPages}>
        Next ›
      </button>
    </nav>
  );
}
