import ProductListCard from '@/components/products/ProductListCard';
import QuietHero from '@/components/flora/QuietHero';
import { getCards } from '@/lib/server/catalogue';
import { selectProducts } from '@/lib/catalogue';
import '@/styles/products.scss';

export const revalidate = 300;

export default async function PremiumCollectionPage() {
  const cards = await getCards().catch(() => []);
  const products = selectProducts(cards, { priceRange: { min: 500 }, sortBy: 'price-desc', pageSize: 60 }).data;

  return (
    <div className="quiet">
      <QuietHero title="Premium Collection" subtitle="A curated selection of premium plants and planters above ₹500" still="anthurium" index={false} />
      <div className="quiet-body">
        {products.length > 0 ? (
          <div className="ruled" style={{ '--cols': 4 }}>
            {products.map((p, i) => <ProductListCard key={p.id} product={p} index={i} />)}
          </div>
        ) : (
          <p>No premium products available</p>
        )}
      </div>
    </div>
  );
}
