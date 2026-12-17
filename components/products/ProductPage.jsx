'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useDispatch } from 'react-redux';
import {
  Droplets, Sun, Thermometer, CloudDrizzle, Sprout, PawPrint, AlertTriangle,
  Minus, Plus, ShoppingBag, PackageCheck, Leaf, HeartHandshake, ChevronRight, Star,
} from 'lucide-react';
import { addItem } from '@/lib/slices/cartSlice';
import { showSuccessToast } from '@/lib/toastHelpers';
import { careHighlights } from '@/lib/productCare';
import { priceWithOffer } from '@/lib/offers';
import { useNow } from '@/lib/useNow';
import { getReviewSummary } from '@/lib/reviews';
import WishlistButton from '@/components/general/WishlistButton';
import OrderButton from '@/components/cart/OrderButton';
import PincodeCheck from '@/components/products/PincodeCheck';
import WhatsAppGlyph from '@/components/general/WhatsAppGlyph';
import { RETURN_SHORT } from '@/lib/policy';
import { asItem, trackItems } from '@/lib/track';
import CloudImage from '@/components/general/CloudImage';
import Spread from '@/components/flora/Spread';
import OfferCountdown from '@/components/general/OfferCountdown';
import '@/styles/pdp.scss';
import '@/styles/wishlistButton.scss';
import '@/styles/flora/pdp.scss';

const LOW_STOCK_THRESHOLD = 10;

const FACT_ICONS = {
  light: Sun,
  water: Droplets,
  temperature: Thermometer,
  humidity: CloudDrizzle,
  care: Sprout,
  pet: PawPrint,
  petWarn: AlertTriangle,
};

const imgSrc = (img) => (typeof img === 'string' ? img : img?.src || img?.url || '');

// A variant/size/colour picker is only worth showing when there is a real choice.
const isPlaceholderLabel = (label) => !label || /^(option|default)$/i.test(String(label).trim());

function Gallery({ images, name, product }) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);

  // Track which slide is centred (native scroll-snap, no carousel library)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setActive(Math.round(track.scrollLeft / track.clientWidth));
      });
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', onScroll);
    };
  }, []);

  const goTo = (i) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="pdp-gallery">
      <div className="pdp-stage">
        <WishlistButton product={product} />
        <div className="pdp-track" ref={trackRef} tabIndex={0} aria-label={`${name} photos`}>
          {images.map((src, i) => (
            <div className="pdp-slide" key={i} aria-hidden={i !== active}>
              <CloudImage
                src={src}
                alt={i === 0 ? name : `${name}, photo ${i + 1}`}
                widths={[640, 960, 1280]}
                sizes="(max-width: 900px) 100vw, 60vw"
                priority={i === 0}
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="pdp-dots" aria-hidden="true">
            {images.map((_, i) => (
              <span key={i} className={i === active ? 'is-active' : ''} />
            ))}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="pdp-thumbs" role="tablist" aria-label="Choose photo">
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photo ${i + 1}`}
              className={`pdp-thumb ${i === active ? 'is-active' : ''}`}
              onClick={() => goTo(i)}
            >
              <CloudImage src={src} alt="" widths={[160]} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductPage({ product, variant = 'page' }) {
  const now = useNow();
  const dispatch = useDispatch();
  const ctaRef = useRef(null);
  const isQuickview = variant === 'quickview';

  const sizes = (product?.sizes || []).filter(Boolean);
  const colors = (product?.colors || []).filter(Boolean);
  const variants = (product?.variants || []).filter((v) => !/^default$/i.test(v.label || v.name || ''));

  const [selectedSize, setSelectedSize] = useState(sizes[0] || null);
  const [selectedColor, setSelectedColor] = useState(colors[0] || null);
  const [selectedVariant, setSelectedVariant] = useState(variants[0] || null);
  const [quantity, setQuantity] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    setSelectedSize(sizes[0] || null);
    setSelectedColor(colors[0] || null);
    setSelectedVariant(variants[0] || null);
    setQuantity(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  useEffect(() => {
    if (product?.id) trackItems('view_item', [asItem(product)]);
    // once per product
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  // Phones: a sticky buy bar whenever the main buttons are not on the screen
  useEffect(() => {
    if (isQuickview || !ctaRef.current) return;
    const io = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      { threshold: 0 }
    );
    io.observe(ctaRef.current);
    return () => io.disconnect();
  }, [isQuickview]);

  // While the sticky bar is up, move the floating buttons out of its way
  useEffect(() => {
    if (isQuickview) return;
    document.body.classList.toggle('pdp-bar-open', showStickyBar);
    return () => document.body.classList.remove('pdp-bar-open');
  }, [showStickyBar, isQuickview]);

  if (!product) return null;

  const images = (product.images || []).map(imgSrc).filter(Boolean);
  if (images.length === 0) images.push('/logo.webp');

  const stock = Number(product.stock ?? product.quantity ?? 0);
  const inStock = stock > 0;
  const lowStock = inStock && stock < LOW_STOCK_THRESHOLD;
  const maxQty = inStock ? Math.min(50, Math.max(1, stock)) : 1;

  // Regular price for the chosen option, then the running offer (lib/offers.js) if any
  const regularPrice = Number(selectedVariant?.price ?? product.price ?? 0);
  const { price, offer } = priceWithOffer(product, regularPrice, now);
  const mrp = Number(product.mrp ?? product.compareAtPrice ?? product.originalPrice);
  const refPrice = offer ? regularPrice : mrp;
  const showRefPrice = Number.isFinite(refPrice) && refPrice > price;
  const saving = showRefPrice ? Math.round((1 - price / refPrice) * 100) : 0;
  const reviewSummary = getReviewSummary(product.slug);

  const facts = careHighlights(product);
  const description = product.knowAboutProduct || product.description || '';
  const boxItems = (product.whatsInTheBox || '').split(/[,|]/).map((s) => s.trim()).filter(Boolean);

  const showSizes = sizes.length > 1;
  const showColors = colors.length > 1;
  const showVariants = variants.length > 1 || (variants.length === 1 && !isPlaceholderLabel(variants[0].label || variants[0].name));
  const fixedSize = !showSizes && sizes[0];

  const optionSummary = [
    selectedSize && `Size: ${selectedSize}`,
    selectedColor && `Colour: ${selectedColor}`,
    selectedVariant && !isPlaceholderLabel(selectedVariant.label || selectedVariant.name) && `Option: ${selectedVariant.label || selectedVariant.name}`,
  ].filter(Boolean);

  const variantLabel = isPlaceholderLabel(selectedVariant?.label || selectedVariant?.name) ? null : selectedVariant?.label || selectedVariant?.name;
  const tracked = [asItem(product, { price, qty: quantity, variant: variantLabel || undefined })];
  const order = {
    items: [{ name: product.name, options: optionSummary, qty: quantity, price, link: `https://www.vrikshvalley.com/products/${product.slug}` }],
    savings: offer ? (regularPrice - price) * quantity : 0,
    quote: Boolean(product.priceOnCustomization),
    tracked,
  };

  const addToCart = () => {
    dispatch(
      addItem({
        id: product.id,
        slug: product.slug || null,
        name: product.name,
        price,
        regularPrice: offer ? regularPrice : null,
        offerBadge: offer ? offer.badge : null,
        image: images[0],
        qty: quantity,
        quantity,
        color: selectedColor,
        size: selectedSize,
        variant: variantLabel,
      })
    );
    trackItems('add_to_cart', tracked);
    showSuccessToast(`${product.name} added to your cart`);
  };

  return (
    <>
      <section className={`pdp ${isQuickview ? 'pdp--quickview' : ''}`}>
        {!isQuickview && (
          <nav className="pdp-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <Link prefetch={false} href="/products">Shop</Link>
            {product.category && (
              <>
                <ChevronRight size={14} aria-hidden="true" />
                <Link prefetch={false} href={`/category/${String(product.category).toLowerCase().replace(/\s+/g, '-')}`}>{product.category}</Link>
              </>
            )}
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{product.name}</span>
          </nav>
        )}

        {!isQuickview && <Spread text={product.name} className="pdp-name" />}

        <div className="pdp-grid">
          <Gallery images={images} name={product.name} product={product} />

          <div className="pdp-info">
            <div className="pdp-badges">
              {product.category && <span className="pdp-badge">{product.category}</span>}
              {product.new_arrivals && <span className="pdp-badge pdp-badge--new">New arrival</span>}
              {product.featured && <span className="pdp-badge pdp-badge--hot">Featured pick</span>}
            </div>

            {isQuickview && <h2 className="pdp-title">{product.name}</h2>}

            {reviewSummary && (
              <a href="#reviews" className="pdp-rating" aria-label={`Rated ${reviewSummary.average} out of 5 from ${reviewSummary.count} reviews`}>
                <span className="pdp-stars" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={16} fill={n <= Math.round(reviewSummary.average) ? 'currentColor' : 'none'} />
                  ))}
                </span>
                <strong>{reviewSummary.average.toFixed(1)}</strong>
                <span>({reviewSummary.count} {reviewSummary.count === 1 ? 'review' : 'reviews'})</span>
              </a>
            )}

            {product.priceOnCustomization ? (
              <div className="pdp-price-block">
                <p className="pdp-price pdp-price--custom">Price on request</p>
                <p className="pdp-price-note">Made to your space. Message us for a personalised quote.</p>
              </div>
            ) : (
              <div className="pdp-price-block">
                <p className="pdp-price">
                  ₹{price.toLocaleString('en-IN')}
                  {showRefPrice && <s className="pdp-mrp">₹{refPrice.toLocaleString('en-IN')}</s>}
                  {saving > 0 && <span className="pdp-save">{saving}% OFF</span>}
                </p>
              </div>
            )}

            <div className={`pdp-stock ${inStock ? 'is-in' : 'is-out'}`}>
              <span className="pdp-stock-dot" aria-hidden="true" />
              {inStock ? (lowStock ? `Only ${stock} left in stock` : 'In stock, ready to ship') : 'Out of stock'}
            </div>

            {fixedSize && <p className="pdp-fixed-option">Comes in a <strong>{fixedSize}</strong></p>}

            {showSizes && (
              <fieldset className="pdp-option">
                <legend>Size</legend>
                <div className="pdp-chips">
                  {sizes.map((s) => (
                    <button key={s} type="button" aria-pressed={selectedSize === s} className={`pdp-chip ${selectedSize === s ? 'is-active' : ''}`} onClick={() => setSelectedSize(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {showColors && (
              <fieldset className="pdp-option">
                <legend>
                  Colour <span>{selectedColor}</span>
                </legend>
                <div className="pdp-chips">
                  {colors.map((c) => (
                    <button key={c} type="button" aria-pressed={selectedColor === c} className={`pdp-chip ${selectedColor === c ? 'is-active' : ''}`} onClick={() => setSelectedColor(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {showVariants && (
              <fieldset className="pdp-option">
                <legend>Option</legend>
                <div className="pdp-chips">
                  {variants.map((v) => {
                    const label = (v.label || v.name || '').trim();
                    const isActive = (selectedVariant?.id ?? selectedVariant?.label) === (v.id ?? v.label);
                    return (
                      <button key={v.id || label} type="button" aria-pressed={isActive} className={`pdp-chip ${isActive ? 'is-active' : ''}`} onClick={() => setSelectedVariant(v)}>
                        {isPlaceholderLabel(label) ? `₹${v.price}` : `${label} · ₹${v.price}`}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="pdp-buy" ref={ctaRef}>
              <div className="pdp-qty" role="group" aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" disabled={quantity <= 1}>
                  <Minus size={18} />
                </button>
                <output aria-live="polite">{quantity}</output>
                <button type="button" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" disabled={quantity >= maxQty}>
                  <Plus size={18} />
                </button>
              </div>

              {!product.priceOnCustomization && (
                <button type="button" className="pdp-cta pdp-cta--cart" onClick={addToCart} disabled={!inStock}>
                  <ShoppingBag size={19} aria-hidden="true" />
                  Add to cart
                </button>
              )}

              <OrderButton order={order} className="pdp-cta pdp-cta--whatsapp" disabled={!inStock && !product.priceOnCustomization}>
                <WhatsAppGlyph />
                {product.priceOnCustomization ? 'Get a quote on WhatsApp' : 'Order on WhatsApp'}
              </OrderButton>
            </div>

            {(inStock || product.priceOnCustomization) && <PincodeCheck />}

            {offer && <OfferCountdown variant="card" offerId={offer.id} />}

            <ul className="pdp-trust">
              <li><PackageCheck size={18} aria-hidden="true" /> <span>{RETURN_SHORT}. We replace it or refund you. <Link prefetch={false} href="/cancellation-refund">How</Link></span></li>
              <li><HeartHandshake size={18} aria-hidden="true" /> Free plant-care help on WhatsApp after you buy</li>
              <li><Leaf size={18} aria-hidden="true" /> {boxItems.length && isQuickview ? `In the box: ${boxItems.join(', ')}` : 'Handpicked and checked before dispatch'}</li>
            </ul>

            {description && (
              <div className="pdp-desc">
                <p className={expanded ? '' : 'is-clamped'}>{description}</p>
                {description.length > (isQuickview ? 180 : 120) && (
                  <button type="button" className="pdp-link-btn" onClick={() => setExpanded((v) => !v)}>
                    {expanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {isQuickview && facts.length > 0 && (
              <ul className="pdp-facts" aria-label="Care at a glance">
                {facts.map(({ key, label, value }) => {
                  const Icon = FACT_ICONS[key] || Leaf;
                  return (
                    <li key={key} className={`pdp-fact pdp-fact--${key}`}>
                      <Icon size={20} aria-hidden="true" />
                      <span>
                        <small>{label}</small>
                        {value}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {!isQuickview && !product.priceOnCustomization && (
        <div className={`pdp-sticky ${showStickyBar ? 'is-visible' : ''}`} aria-hidden={!showStickyBar}>
          <div className="pdp-sticky-info">
            <strong>{product.name}</strong>
            <span>₹{(price * quantity).toLocaleString('en-IN')}</span>
          </div>
          <button type="button" className="pdp-cta pdp-cta--cart" onClick={addToCart} disabled={!inStock} tabIndex={showStickyBar ? 0 : -1}>
            Add to cart
          </button>
          <OrderButton order={order} className="pdp-cta pdp-cta--whatsapp" disabled={!inStock} tabIndex={showStickyBar ? 0 : -1} aria-label="Order on WhatsApp">
            <WhatsAppGlyph size={18} /> Order
          </OrderButton>
        </div>
      )}
    </>
  );
}
