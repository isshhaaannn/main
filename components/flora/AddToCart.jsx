'use client';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { ShoppingBag, Check } from 'lucide-react';
import { addItem } from '@/lib/slices/cartSlice';
import { priceWithOffer } from '@/lib/offers';
import { defaultOptions } from '@/lib/cartItems';
import { asItem, trackItems } from '@/lib/track';

const imageSrc = (img) => (typeof img === 'string' ? img : img?.url || img?.src || null);

/** Adds one of a product to the cart, the same way a plate card does. */
export default function AddToCart({ product, className = 'flora-btn flora-btn--solid' }) {
  const dispatch = useDispatch();
  const [added, setAdded] = useState(false);
  if (!product) return null;

  const add = () => {
    const options = defaultOptions(product);
    const variant = options.variant && Array.isArray(product.variants)
      ? product.variants.find((v) => v && (v.label || v.name) === options.variant)
      : null;
    const base = Number(variant?.price ?? product.price ?? 0);
    const { price, regularPrice, offer } = priceWithOffer(product, base);
    dispatch(addItem({
      id: product.id,
      slug: product.slug || null,
      name: product.name,
      price,
      regularPrice: offer ? regularPrice : null,
      offerBadge: offer ? offer.badge : null,
      image: imageSrc(product.images?.[0]),
      qty: 1,
      quantity: 1,
      ...options,
    }));
    trackItems('add_to_cart', [asItem(product, { price, variant: options.variant || undefined })]);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <button type="button" className={className} onClick={add} aria-live="polite">
      {added ? <Check size={16} strokeWidth={1.75} aria-hidden="true" /> : <ShoppingBag size={16} strokeWidth={1.5} aria-hidden="true" />}
      {added ? 'In your cart' : 'Add to cart'}
    </button>
  );
}
