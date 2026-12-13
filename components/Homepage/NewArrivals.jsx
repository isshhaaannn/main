'use client';

import ProductShelf from '@/components/Homepage/ProductShelf';

// every card in this row carries the "New Arrival" label
const flag = (product) => ({ ...product, new_arrivals: true });

export default function NewArrivals() {
  return (
    <ProductShelf
      eyebrow="Freshly Arrived"
      title="New Arrivals"
      href="/products?filter=new-arrivals"
      query={{ new_arrival: true, pageSize: 12 }}
      prepare={flag}
      slideKey="new-arrivals"
    />
  );
}
