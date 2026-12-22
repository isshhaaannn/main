import Link from 'next/link';
import { redirect } from 'next/navigation';
import ProductListCard from '@/components/products/ProductListCard';
import OfferCountdown from '@/components/general/OfferCountdown';
import { getCards } from '@/lib/server/catalogue';
import { loadOffers } from '@/lib/server/offersStore';
import { selectProducts } from '@/lib/catalogue';
import { OFFERS_LIVE, getActiveOffers, offerMatchesProduct, getOfferForProduct } from '@/lib/offers';
import '@/styles/products.scss';
import QuietHero from '@/components/flora/QuietHero';

// Prices and offer windows stay fresh without a database read per visit.
export const revalidate = 300;

const PER_OFFER = 8;

/**
 * Offers page. Every offer, countdown and discounted price here comes from
 * lib/offers.js, the same source the product pages, cart and checkout use.
 */
export default async function OffersPage() {
  if (!OFFERS_LIVE) redirect('/products');
  await loadOffers();
  const offers = getActiveOffers();

  let catalogue = [];
  if (offers.length) {
    const cards = await getCards().catch(() => []);
    catalogue = selectProducts(cards, { pageSize: 10000, sortBy: 'featured' }).data;
  }

  // A product appears under the offer that actually applies to it (its best one),
  // so the same plant is not listed twice at two different prices.
  const sections = offers
    .map((offer) => {
      const products = catalogue.filter(
        (p) => offerMatchesProduct(offer, p) && getOfferForProduct(p)?.id === offer.id && Number(p.stock ?? p.quantity ?? 0) > 0
      );
      return { offer, products: products.slice(0, PER_OFFER), total: products.length };
    })
    .filter((s) => s.total > 0);

  const best = offers.reduce((m, o) => Math.max(m, o.discountPercent), 0);

  return (
    <div className="quiet">
      <QuietHero title={best ? `Up to ${best}% off` : 'Offers'} subtitle="Offer prices apply automatically on the product page, in your cart and when you order on WhatsApp." still="calathea" index={sections.map(({ offer }) => ({ label: `${offer.title}, ${offer.badge.toLowerCase()}`, href: `#${offer.id}` }))} />
      <div className="quiet-body offers-body">

      {sections.length > 0 ? (
        <>

          {sections.map(({ offer, products, total }) => (
            <section key={offer.id} id={offer.id} className="offer-block" aria-labelledby={`${offer.id}-title`}>
              <div className="offer-block-head">
                <div>
                  <span className="offer-block-badge">{offer.badge}</span>
                  <h2 id={`${offer.id}-title`}>{offer.title}</h2>
                  <p>{offer.tagline}</p>
                </div>
                <OfferCountdown variant="card" offerId={offer.id} label="Offer" />
              </div>

              <div className="ruled" style={{ '--cols': 4 }}>
                {products.map((product, i) => (
                  <ProductListCard key={product.id} product={product} index={i} />
                ))}
              </div>

              {total > products.length && (
                <Link
                  className="bracket"
                  href={
                    offer.match?.category
                      ? `/category/${offer.match.category.toLowerCase().replace(/\s+/g, '-')}`
                      : offer.match?.featured
                        ? '/products?filter=featured'
                        : '/premium-collection'
                  }
                >
                  See all {total} products in this offer
                </Link>
              )}
            </section>
          ))}
        </>
      ) : (
        <div className="offers-empty">
          <h2>New offers are on their way</h2>
          <p>There are no offers running right now. Browse the full collection in the meantime.</p>
          <Link prefetch={false} href="/products" className="bracket">
            Shop all plants
          </Link>
        </div>
      )}
      </div>
    </div>
  );
}
