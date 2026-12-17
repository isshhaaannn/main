'use client';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useSaved } from '@/lib/saved';

/** The heart in the header. On phones the menu carries it instead (Navbar). */
export default function SavedLink() {
  const count = useSaved().length;
  return (
    <Link prefetch={false} href="/saved" className="saved-link nav-action" aria-label={count ? `Saved, ${count} item${count === 1 ? '' : 's'}` : 'Saved'}>
      <span className="icon-wrapper">
        <Heart size={20} strokeWidth={1.4} aria-hidden="true" />
        {count > 0 && <span key={count} className="cart-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
      </span>
      <span className="nav-action-label">Saved</span>
    </Link>
  );
}

export function SavedMenuItem({ onClick }) {
  const count = useSaved().length;
  return <Link prefetch={false} href="/saved" className="mobile-nav-item" onClick={onClick}>Saved plants{count ? ` (${count})` : ''}</Link>;
}
