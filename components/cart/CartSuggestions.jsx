'use client';

import { useEffect, useState } from 'react';
import { getProducts } from '@/lib/services/productService';
import ProductListCard from '@/components/products/ProductListCard';
import '@/styles/products.scss';

/** A row of featured products that are not already in the cart. */
export default function CartSuggestions({ items }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let live = true;
    getProducts({ featured: true, pageSize: 16 })
      .then(({ data }) => live && setProducts(data || []))
      .catch((error) => console.error('Error loading suggestions:', error));
    return () => {
      live = false;
    };
  }, []);

  const inCart = new Set(items.map((item) => item.id));
  const picks = products.filter((p) => !inCart.has(p.id) && Number(p.stock) > 0).slice(0, 4);
  if (picks.length === 0) return null;

  return (
    <section className="vv-suggest" aria-labelledby="vv-suggest-title">
      <h2 id="vv-suggest-title">You may also like</h2>
      <div className="vv-suggest__grid">
        {picks.map((product) => (
          <ProductListCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
