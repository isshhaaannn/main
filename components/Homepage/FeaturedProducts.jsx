import ProductShelf from '@/components/Homepage/ProductShelf';

export default function FeaturedProducts() {
  return (
    <ProductShelf
      eyebrow="Handpicked Greens"
      title="Featured Products"
      href="/products?filter=featured"
      query={{ featured: true, pageSize: 8 }}
      slideKey="featured"
    />
  );
}
