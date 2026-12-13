import { blogPosts } from "@/lib/blogData";
import { getCategories } from "@/lib/services/productService";
import { getCards } from "@/lib/server/catalogue";

export const revalidate = 3600;

export default async function sitemap() {
  const baseUrl = "https://www.vrikshvalley.com";

  const staticRoutes = [
    "",
    "/about-us",
    "/contact-us",
    "/faqs",
    "/products",
    "/blogs",
    "/offers",
    "/testimonials",
    "/plant-doctor",
    "/our-story",
    "/join-green-movement",
    "/where-nature-meets-nurture",
    "/privacy-policy",
    "/terms-conditions",
    "/terms-of-services",
    "/shipping-policies",
    "/cancellation-refund",
    "/disclaimer",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === "" || route === "/products" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/products" ? 0.9 : 0.8,
  }));

  const blogRoutes = (blogPosts || [])
    .filter((b) => b?.slug)
    .map((b) => ({
      url: `${baseUrl}/blogs/${b.slug}`,
      ...(b.date && !Number.isNaN(Date.parse(b.date)) ? { lastModified: new Date(b.date).toISOString() } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  let categoryRoutes = [];
  let productRoutes = [];

  try {
    const { data: categories } = await getCategories();
    if (Array.isArray(categories)) {
      for (const cat of categories) {
        if (cat?.slug) {
          categoryRoutes.push({
            url: `${baseUrl}/category/${cat.slug}`,
            changeFrequency: "weekly",
            priority: 0.75,
          });
          for (const sub of cat.subcategories || []) {
            if (sub?.slug) {
              categoryRoutes.push({
                url: `${baseUrl}/category/${cat.slug}/${sub.slug}`,
                changeFrequency: "weekly",
                priority: 0.7,
              });
            }
          }
        }
      }
    }
  } catch {
    // Fallback to static/blog routes if Firestore is unavailable at build time
  }

  try {
    const products = await getCards();
    if (Array.isArray(products)) {
      productRoutes = products
        .filter((p) => p?.slug && p.id !== "plant-doctor")
        .map((p) => ({
          url: `${baseUrl}/products/${p.slug}`,
          ...(p.updated_at || p.created_at ? { lastModified: p.updated_at || p.created_at } : {}),
          changeFrequency: "daily",
          priority: 0.8,
        }));
    }
  } catch {
    // Fallback gracefully
  }

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes];
}
