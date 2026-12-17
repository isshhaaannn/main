'use client';

import Link from 'next/link';
import { Star, ShoppingCart, Heart } from 'lucide-react';
import { useState, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { addItem } from '@/lib/slices/cartSlice';
import { priceWithOffer } from '@/lib/offers';
import { useNow } from '@/lib/useNow';
import { defaultOptions } from '@/lib/cartItems';
import { toggleSaved, useIsSaved } from '@/lib/saved';
import { showSuccessToast } from '@/lib/toastHelpers';
import { asItem, track, trackItems } from '@/lib/track';
import { getReviewSummary } from '@/lib/reviews';
import { parseCareDetails } from '@/lib/productCare';
import CloudImage from '@/components/general/CloudImage';
import '@/styles/flora/plateCard.scss';

const getImageSrc = (img) => {
  if (!img) return '';
  return typeof img === 'string' ? img : (img.src || img.url || '');
};

// Real pricing only: a strikethrough price is shown solely when the product
// record carries an actual MRP / compare-at price above the selling price.
// (Previously a random 10-60% "discount" and a random review count were
// generated from the product ID, which is misleading to customers.)
const getReferencePrice = (product, currentPrice) => {
  const ref = Number(product?.mrp ?? product?.compareAtPrice ?? product?.originalPrice);
  return Number.isFinite(ref) && ref > currentPrice ? ref : null;
};

export default function ProductListCard({ product, viewMode = 'grid', eager = false, index = null }) {
  const plateNo = index === null ? null : String(index + 1).padStart(2, '0');
  const isWishlisted = useIsSaved(product.id);
  // the second photo is only downloaded once someone actually hovers the card
  const [hasHovered, setHasHovered] = useState(false);
  const dispatch = useDispatch();
  const now = useNow();

  const primaryImage = getImageSrc(product.images?.[0]);
  const secondaryImage = product.images?.[1] ? getImageSrc(product.images[1]) : primaryImage;

  // the photograph travels: it becomes the product page's large picture (see "product-photo" in system.scss)
  const windowRef = useRef(null);
  const carryPhoto = () => {
    document.querySelectorAll('.pdp-stage, .plate-card__window').forEach((el) => { el.style.viewTransitionName = 'none'; });
    if (windowRef.current) windowRef.current.style.viewTransitionName = 'product-photo';
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const options = defaultOptions(product);
    const chosenVariant = options.variant && Array.isArray(product.variants)
      ? product.variants.find((v) => v && (v.label || v.name) === options.variant)
      : null;
    const basePrice = Number(chosenVariant?.price ?? product.price ?? 0);
    const { price: productPrice, regularPrice, offer } = priceWithOffer(product, basePrice);

    dispatch(addItem({
      id: product.id,
      slug: product.slug || null,
      name: product.name,
      price: productPrice,
      regularPrice: offer ? regularPrice : null,
      offerBadge: offer ? offer.badge : null,
      image: getImageSrc(product.images?.[0]),
      qty: 1,
      quantity: 1,
      ...options,
    }));
    trackItems('add_to_cart', [asItem(product, { price: productPrice, variant: options.variant || undefined })]);
  };

  const toggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (toggleSaved(product)) showSuccessToast('Saved. Find it under the heart or in the menu.');
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} size={14} fill="currentColor" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<Star key={i} size={14} fill="currentColor" className="half-star" />);
      } else {
        stars.push(<Star key={i} size={14} />);
      }
    }
    return stars;
  };

  // Tag Logic
  // Determine if this product is a plant (by category, tags or explicit type)
  const categoryStr = (product.category || '').toString().toLowerCase();
  const tags = (product.tags || []).map(t => (typeof t === 'string' ? t.toLowerCase() : ''));
  const isPlantProduct = categoryStr.includes('plant') || tags.includes('plant') || (product.type || '').toString().toLowerCase() === 'plant' || (product.productType || '').toString().toLowerCase() === 'plant';

  // Tag Logic - only apply these badges for plant products
  const petText = String(product.petFriendly || '');
  const isPetFriendly = isPlantProduct && (product.petFriendly === true || (/pet[- ]?friendly|yes/i.test(petText) && !/not/i.test(petText)) || tags.includes('pet-friendly') || tags.includes('pet friendly'));
  // Low light only when the product's own care data says so
  const sunlight = parseCareDetails(product.additionalDetails).find((r) => r.key === 'light')?.value || product.light || '';
  const isLowLight = isPlantProduct && (/low/i.test(sunlight) || tags.includes('low-light') || tags.includes('low light'));

  const { price: offerPrice, regularPrice, offer } = priceWithOffer(product, undefined, now);
  const reviewSummary = getReviewSummary(product.slug);

  return (
    <Link
      href={`/products/${product.slug}`}
      className={`plate-card plate-card--${viewMode}${product.stock > 0 ? '' : ' is-sold-out'}`}
      onClick={carryPhoto}
    >
      <div className="plate-card__mat" onMouseEnter={() => setHasHovered(true)}>
        {plateNo && <span className="ring plate-card__no" aria-hidden="true">{plateNo}</span>}
        <div className="plate-card__window" ref={windowRef}>
          {primaryImage ? (
            <>
              <CloudImage
                src={primaryImage}
                alt={product.name || ''}
                className="plate-card__img"
                sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw"
                eager={eager}
              />
              {hasHovered && secondaryImage !== primaryImage && (
                <CloudImage
                  src={secondaryImage}
                  alt=""
                  className="plate-card__img plate-card__img--alt"
                  sizes="(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 25vw"
                />
              )}
            </>
          ) : (
            <div className="plate-card__img plate-card__img--empty" />
          )}
        </div>
        {offer?.badge && product.stock > 0 && <span className="plate-card__tag">{offer.badge}</span>}
        {!offer?.badge && product.new_arrivals && product.stock > 0 && <span className="plate-card__tag plate-card__tag--ink">New</span>}
        {product.stock <= 0 && <span className="plate-card__stamp">Sold out</span>}
        <button
          className={`plate-card__keep${isWishlisted ? ' is-on' : ''}`}
          onClick={toggleWishlist}
          aria-label={`Save ${product.name}`}
          aria-pressed={isWishlisted}
        >
          <Heart size={16} strokeWidth={1.5} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="plate-card__caption">
        <h3 className="plate-card__name">{product.name}</h3>
        <p className="plate-card__meta">
          {[product.subcategories?.[0] || product.category, isPetFriendly && 'pet friendly', isLowLight && 'low light']
            .filter(Boolean)
            .join(' · ')}
        </p>
        {viewMode === 'list' && product.description && <p className="plate-card__desc">{product.description}</p>}
        {reviewSummary?.count > 0 && (
          <p className="plate-card__rating" aria-label={`Rated ${reviewSummary.average} out of 5 from ${reviewSummary.count} reviews`}>
            <Star size={12} fill="currentColor" strokeWidth={0} /> {reviewSummary.average} <span>({reviewSummary.count})</span>
          </p>
        )}
        <div className="plate-card__foot">
          {product.priceOnCustomization ? (
            <span className="plate-card__price plate-card__price--ask">Price on request</span>
          ) : (
            (() => {
              const mrp = getReferencePrice(product, regularPrice);
              const strike = offer ? regularPrice : mrp;
              return (
                <span className="plate-card__price" data-price>
                  ₹{offerPrice}
                  {strike && strike > offerPrice && <s>₹{strike}</s>}
                  {product.variants && product.variants.length > 1 && <small>onwards</small>}
                </span>
              );
            })()
          )}
          {product.priceOnCustomization ? (
            <button
              className="plate-card__add"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const url = `https://wa.me/919204745612?text=${encodeURIComponent(
                  `Hi, I'm interested in customizing this product -- ${product.name || ''}`
                )}`;
                window.open(url, '_blank', 'noopener');
                track('whatsapp_chat', { page: window.location.pathname });
              }}
              aria-label={`Ask about customising ${product.name || ''} on WhatsApp`}
            >
              Ask
            </button>
          ) : product.stock > 0 ? (
            <button className="plate-card__add" onClick={handleAddToCart} aria-label={`Add ${product.name} to cart`}>
              <ShoppingCart size={15} strokeWidth={1.6} aria-hidden="true" />
              <span>Add</span>
            </button>
          ) : (
            <button className="plate-card__add" disabled>Sold out</button>
          )}
        </div>
      </div>
    </Link>
  );
}
