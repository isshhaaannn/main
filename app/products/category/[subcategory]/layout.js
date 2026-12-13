export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { subcategory } = await params;
  const name = subcategory.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: name,
    alternates: { canonical: `/products/category/${subcategory}` },
  };
}

export default function ProductsSubcategoryLayout({ children }) {
  return children;
}
