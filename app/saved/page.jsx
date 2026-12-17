'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import PlateHeader from '@/components/flora/PlateHeader';
import ProductListCard from '@/components/products/ProductListCard';
import { useSaved } from '@/lib/saved';
import { getProductById } from '@/lib/services/productService';
import '@/styles/flora/sections.scss';

const GONE = 'Product not found';

export default function SavedPage() {
  const saved = useSaved();
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState({}); // id → today's record, 'gone', or 'failed'

  useEffect(() => { setReady(true); }, []);
  useEffect(() => {
    const missing = saved.filter((i) => !(i.id in live));
    if (!missing.length) return undefined;
    let on = true;
    Promise.all(missing.map((i) => getProductById(i.id).then(({ data, error }) => [i.id, data || (error?.message === GONE ? 'gone' : 'failed')])))
      .then((rows) => { if (on) setLive((l) => ({ ...l, ...Object.fromEntries(rows) })); });
    return () => { on = false; };
  }, [saved, live]);

  const products = saved.map((i) => live[i.id]).filter((p) => p && typeof p === 'object');
  const waiting = !ready || saved.some((i) => !(i.id in live));
  const failed = saved.some((i) => live[i.id] === 'failed');
  const line = waiting
    ? 'Fetching your plants…'
    : products.length
      ? `${products.length} ${products.length === 1 ? 'product' : 'products'}, at today’s prices`
      : failed ? '' : 'Tap the heart on any product to keep it here.';

  return (
    <main className="saved-page">
      <PlateHeader title="Saved plants" description={line} />
      {products.length > 0 && (
        <div className="flora-shelf__grid saved-page__grid">
          {products.map((p) => <ProductListCard key={p.id} product={p} />)}
        </div>
      )}
      {!waiting && failed && (
        <p className="saved-page__note" role="alert">
          We could not load {products.length ? 'some of your saved plants' : 'your saved plants'}.{' '}
          <button type="button" className="bracket" onClick={() => setLive((l) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== 'failed')))}>Try again</button>
        </p>
      )}
      <p className="saved-page__note"><Link prefetch={false} href="/products" className="bracket">See all plants and planters</Link></p>
    </main>
  );
}
