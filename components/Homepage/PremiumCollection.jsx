import ProductShelf from '@/components/Homepage/ProductShelf';
import { HOME_SHELVES } from '@/lib/catalogue';
import '@/styles/premiumSection.scss';

export default function PremiumCollection({ products }) {
  return (
    <ProductShelf
      eyebrow="Premium Picks"
      title="Premium Collection"
      href="/premium-collection"
      initial={products}
      query={HOME_SHELVES.premium}
      slideKey="premium"
    />
  );
}
