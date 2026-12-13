import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { getCategories } from "@/lib/services/productService";
import { listingData } from "@/lib/server/catalogue";
import CategoryView from "./CategoryView";

// Built on the first visit, then served from cache and refreshed every 5 minutes,
// so the title and hero image are in the HTML instead of waiting for scripts.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export default async function CategoryPage({ params }) {
  const { category: slug } = await params;
  const { data } = await getCategories();
  const found = data.find((c) => c.slug === slug);
  if (data.length && !found) notFound();
  // Plain JSON only across the server/client boundary. When the lookup fails,
  // the client looks again.
  const category = found ? JSON.parse(JSON.stringify(found)) : undefined;

  const { desktop, mobile } = category?.imageUrl || {};
  if (desktop) preload(desktop, { as: "image", fetchPriority: "high", media: mobile ? "(min-width: 769px)" : undefined });
  if (mobile) preload(mobile, { as: "image", fetchPriority: "high", media: "(max-width: 768px)" });

  return <CategoryView initialCategory={category} initial={await listingData({ category: slug })} />;
}
