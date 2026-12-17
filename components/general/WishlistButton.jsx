'use client';
import { Heart } from 'lucide-react';
import { toggleSaved, useIsSaved } from '@/lib/saved';
import { showSuccessToast } from '@/lib/toastHelpers';

/** The heart on the product page. Saves without an account (lib/saved.js). */
export default function WishlistButton({ product, className = '' }) {
  const saved = useIsSaved(product.id);
  const toggle = () => {
    if (toggleSaved(product)) showSuccessToast('Saved. Find it under the heart or in the menu.');
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className={`wishlist-button ${className} ${saved ? 'active' : ''}`}
      aria-pressed={saved}
      aria-label={`Save ${product.name}`}
    >
      <Heart className="heart-icon" fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
