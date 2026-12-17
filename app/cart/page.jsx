"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Leaf, Sparkles, CreditCard, Truck, RotateCcw, MessageCircle, Sprout } from "lucide-react";
import { ONLINE_PAYMENTS_ENABLED, PAYMENTS_COMING_SOON } from "@/lib/commerce";
import Navbar from "@/components/general/Navbar";
import Topbar from "@/components/general/Topbar";
import Footer from "@/components/general/Footer";
import CartLine from "@/components/cart/CartLine";
import CartSuggestions from "@/components/cart/CartSuggestions";
import OrderButton from "@/components/cart/OrderButton";
import WhatsAppGlyph from "@/components/general/WhatsAppGlyph";
import OfferCountdown from "@/components/general/OfferCountdown";
import { useCartLines, formatINR } from "@/lib/hooks/useCartLines";
import "@/styles/cart.scss";
import { RETURN_SHORT } from '@/lib/policy';
import { DELIVERY_RANGE } from '@/lib/delivery';

/**
 * Cart page: item rows on the left and a sticky order summary on the right (a
 * bottom bar on phones), with a few suggestions underneath.
 */
export default function CartPage() {
  const cart = useCartLines();
  const { items, count, subtotal, savings, isLoading } = cart;
  const hasItems = items.length > 0;

  // Phones show a sticky order bar; move the floating buttons out of its way
  // (like the product page does).
  useEffect(() => {
    if (!hasItems) return;
    document.body.classList.add("cart-bar-open");
    return () => document.body.classList.remove("cart-bar-open");
  }, [hasItems]);

  return (
    <>
      <Topbar />
      <Navbar />
      <main className="vv-cartpage">
        <div className="vv-cartpage__inner">
          <div className="vv-cartpanel">
          <header className="vv-cartpage__head">
            <h1>
              Your Cart
              {/* always takes its place, so the heading does not move when the count arrives */}
              <span className="vv-cartpage__count" style={isLoading ? { visibility: "hidden" } : undefined}>
                {count} {count === 1 ? "item" : "items"}
              </span>
            </h1>
            <Link prefetch={false} href="/products" className="vv-cartpage__back">
              <ArrowLeft size={18} aria-hidden="true" /> Continue shopping
            </Link>
          </header>

          {/* keys stop React turning skeleton nodes into the next state, which reads as a layout shift */}
          {isLoading ? (
            <div key="loading" className="vv-cartpage__grid" aria-busy="true">
              <div className="vv-cartpage__list">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="vv-skeleton-line vv-skeleton-line--tall" />
                ))}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div key="empty" className="vv-cart-empty vv-cart-empty--page">
              <div className="vv-cart-empty__art" aria-hidden="true">
                <span className="vv-cart-empty__halo" />
                <Image src="/hero/money-plant-cutout.webp" alt="" width={180} height={272} priority />
              </div>
              <h2>Your cart is empty</h2>
              <p>Looks like you haven&apos;t added anything to your cart yet.</p>
              <div className="vv-cart-empty__actions">
                <Link prefetch={false} href="/products" className="vv-btn vv-btn--stone">
                  <Leaf size={18} aria-hidden="true" /> Start Shopping
                </Link>
                <Link prefetch={false} href="/offers" className="vv-btn vv-btn--pebble">
                  <Sparkles size={18} aria-hidden="true" /> See offers
                </Link>
              </div>
            </div>
          ) : (
            <div key="lines" className="vv-cartpage__grid">
              <section className="vv-cartpage__list" aria-label="Items in your cart">
                {savings > 0 && (
                  <p className="vv-drawer__savings">
                    <Sparkles size={16} aria-hidden="true" /> You are saving <strong>{formatINR(savings)}</strong> with this week’s offers
                  </p>
                )}
                <ul>
                  {items.map((item) => (
                    <CartLine
                      key={item.key || item.id}
                      size="roomy"
                      item={item}
                      qty={cart.qtyOf(item)}
                      unit={cart.unitPrice(item)}
                      onIncrement={() => cart.increment(item)}
                      onDecrement={() => cart.decrement(item)}
                      onRemove={() => cart.remove(item)}
                    />
                  ))}
                </ul>
                <OfferCountdown variant="card" />
              </section>

              <aside className="vv-summary" aria-label="Order summary">
                <h2>Order Summary</h2>
                <dl>
                  <div>
                    <dt>Subtotal ({count} {count === 1 ? "item" : "items"})</dt>
                    <dd>{formatINR(subtotal)}</dd>
                  </div>
                  {savings > 0 && (
                    <div className="is-saving">
                      <dt>You save</dt>
                      <dd>{formatINR(savings)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Shipping</dt>
                    <dd><span className="vv-free">FREE</span></dd>
                  </div>
                  <div>
                    <dt>Tax</dt>
                    <dd className="is-muted">Confirmed on WhatsApp</dd>
                  </div>
                  <div className="vv-summary__total">
                    <dt>Total</dt>
                    <dd>{formatINR(subtotal)}</dd>
                  </div>
                </dl>
                <p className="vv-drawer__note">Includes free shipping</p>

                {ONLINE_PAYMENTS_ENABLED ? (
                  <>
                    <Link href="/checkout" className="vv-btn vv-btn--stone">
                      <CreditCard size={18} aria-hidden="true" /> Proceed to Checkout
                    </Link>
                    <OrderButton className="vv-btn vv-btn--whatsapp" order={cart.order}>
                      <WhatsAppGlyph /> Order on WhatsApp
                    </OrderButton>
                  </>
                ) : (
                  <>
                    <OrderButton className="vv-btn vv-btn--whatsapp" order={cart.order}>
                      <WhatsAppGlyph /> Order on WhatsApp
                    </OrderButton>
                    <p className="vv-drawer__note">
                      <CreditCard size={14} aria-hidden="true" /> {PAYMENTS_COMING_SOON}
                    </p>
                  </>
                )}

                <ul className="vv-summary__trust">
                  <li><Truck size={18} aria-hidden="true" /> Free shipping, {DELIVERY_RANGE} across India</li>
                  <li>
                    <RotateCcw size={18} aria-hidden="true" />
                    <span>{RETURN_SHORT}. <Link href="/cancellation-refund">Returns policy</Link></span>
                  </li>
                  <li><MessageCircle size={18} aria-hidden="true" /> Order and get help on WhatsApp</li>
                  <li><Sprout size={18} aria-hidden="true" /> Checked before it leaves us</li>
                </ul>
              </aside>

              {/* phones: the total and the order button stay in reach */}
              <div className="vv-cartpage__bar">
                <div>
                  <small>Total · Free shipping</small>
                  <strong>{formatINR(subtotal)}</strong>
                </div>
                {ONLINE_PAYMENTS_ENABLED ? (
                  <Link href="/checkout" className="vv-btn vv-btn--stone">
                    <CreditCard size={18} aria-hidden="true" /> Checkout
                  </Link>
                ) : (
                  <OrderButton className="vv-btn vv-btn--whatsapp" order={cart.order}>
                    <WhatsAppGlyph size={18} /> Order
                  </OrderButton>
                )}
              </div>
            </div>
          )}
          </div>

          {!isLoading && <CartSuggestions items={items} />}
        </div>
      </main>
      <Footer />
    </>
  );
}
