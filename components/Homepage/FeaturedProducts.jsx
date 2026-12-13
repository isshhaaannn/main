import ProductShelf from '@/components/Homepage/ProductShelf';
import { HOME_SHELVES } from '@/lib/catalogue';

export default function FeaturedProducts({ products }) {
  return (
    <ProductShelf
      eyebrow="Handpicked Greens"
      title="Featured Products"
      href="/products?filter=featured"
      initial={products}
      query={HOME_SHELVES.featured}
      slideKey="featured"
    />
  );
}
