import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { getCategories } from "@/lib/services/productService";
import { subcategoryImage } from "@/lib/subcategoryImages";
import { listingData } from "@/lib/server/catalogue";
import SubcategoryView from "./SubcategoryView";

// Same as the category page: header in the HTML, refreshed every 5 minutes.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export default async function SubcategoryPage({ params }) {
  const { category: categorySlug, subcategory: subcategorySlug } = await params;
  const { data } = await getCategories();
  const foundCategory = data.find((c) => c.slug === categorySlug);
  const foundSubcategory = foundCategory?.subcategories?.find((s) => s.slug === subcategorySlug);
  const found = foundCategory && foundSubcategory;
  if (data.length && !found) notFound();
  const category = found ? JSON.parse(JSON.stringify(foundCategory)) : undefined;
  const subcategory = found ? JSON.parse(JSON.stringify(foundSubcategory)) : undefined;

  const { desktop, mobile } = subcategoryImage(subcategory);
  if (desktop) preload(desktop, { as: "image", fetchPriority: "high", media: mobile ? "(min-width: 769px)" : undefined });
  if (mobile) preload(mobile, { as: "image", fetchPriority: "high", media: "(max-width: 768px)" });

  const initial = await listingData({ category: categorySlug, subcategory: subcategorySlug });

  return <SubcategoryView initialCategory={category} initialSubcategory={subcategory} initial={initial} />;
}
