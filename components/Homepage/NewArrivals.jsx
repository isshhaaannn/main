'use client';

import ProductShelf from '@/components/Homepage/ProductShelf';
import { HOME_SHELVES } from '@/lib/catalogue';

// every card in this row carries the "New Arrival" label
const flag = (product) => ({ ...product, new_arrivals: true });

export default function NewArrivals({ products }) {
  return (
    <ProductShelf
      eyebrow="Freshly Arrived"
      title="New Arrivals"
      href="/products?filter=new-arrivals"
      initial={products}
      query={HOME_SHELVES.newArrivals}
      prepare={flag}
      slideKey="new-arrivals"
    />
  );
}
