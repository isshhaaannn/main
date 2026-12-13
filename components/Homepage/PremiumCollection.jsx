import ProductShelf from '@/components/Homepage/ProductShelf';
import '@/styles/premiumSection.scss';

export default function PremiumCollection() {
  return (
    <ProductShelf
      eyebrow="Premium Picks"
      title="Premium Collection"
      href="/premium-collection"
      query={{ priceRange: { min: 500 }, sortBy: 'price-desc', pageSize: 8 }}
      slideKey="premium"
    />
  );
}
