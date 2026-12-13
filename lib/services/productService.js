/**
 * Firestore Product Service
 *
 * Handles all product-related operations with Firestore including:
 * - Fetching products with filters, sorting, pagination
 * - Search functionality
 */

import { normalizePriceVariants } from "../productPricing.js";
import { selectProducts, serializeTimestamps } from "../catalogue.js";

const sdk = () => import("../firestore");

// Short-lived cache for catalogue lists: the home page alone asks for the
// product list several times, and every filter change asked again. Single
// product reads (product page, cart prices) are deliberately not cached.
const CACHE_MS = 2 * 60 * 1000;
const cache = new Map();

function cached(key, load) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const value = load().catch((error) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, { at: Date.now(), value });
  return value;
}

// The browser asks our own cached list, which holds card fields only, so a page
// downloads just what it shows.
const asDoc = (product) => ({ id: product.id, data: () => product });

async function fetchCards(params) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(query ? `/api/products?${query}` : "/api/products");
  if (!res.ok) throw new Error(`products request failed: ${res.status}`);
  return (await res.json()).products;
}

function productDocs(category = null, { featured = false } = {}) {
  const key = `products:${category || "*"}${featured ? ":featured" : ""}`;
  return cached(key, async () => {
    const params = { ...(category ? { category } : {}), ...(featured ? { featured: "1" } : {}) };
    return (await fetchCards(params)).map(asDoc);
  });
}

/**
 * Get products with filters, sorting, and pagination
 */
export async function getProducts({
  category = null,
  subcategory = null,
  priceRange = null,
  sortBy = "newest", // newest, price-asc, price-desc, rating, featured
  pageSize = 20,
  page = 1,
  featured = null,
  newArrival = null,
  inStock = null,
} = {}) {
  try {
    // One list (the category's, the featured ones, or everything); the rest is filtered here
    const docs = await productDocs(category, { featured: featured === true && !category });

    // Get all products and filter client-side to avoid complex indexes
    let products = docs.map((doc) => {
      const rawData = doc.data();
      const serializedData = serializeTimestamps(rawData);
      const priceNorm = normalizePriceVariants(serializedData);

      return {
        id: doc.id,
        ...serializedData,
        // Ensure images is always an array
        images:
          serializedData.images ||
          (serializedData.image ? [serializedData.image] : []),
        // Normalized price and variants
        price: priceNorm.price || 0,
        // detect price-on-customization markers from raw fields or when normalized price is zero
        priceOnCustomization:
          serializedData.priceOnCustomization === true ||
          String(serializedData.Price || serializedData.price || "")
            .toLowerCase()
            .includes("custom") ||
          (priceNorm &&
            typeof priceNorm.price === "number" &&
            priceNorm.price === 0),
        variants: priceNorm.variants,
        // Ensure stock/quantity is set
        stock:
          serializedData.stock !== undefined
            ? serializedData.stock
            : serializedData.quantity || 0,
      };
    });

    return {
      ...selectProducts(products, { subcategory, priceRange, sortBy, pageSize, page, featured, newArrival, inStock }),
      error: null,
    };
  } catch (error) {
    console.error("Error fetching products:", error);
    return { data: [], hasMore: false, error };
  }
}

/** A stored record shaped as the site shows one product. */
export function shapeProduct(id, raw) {
  const data = serializeTimestamps(raw);
  return {
    id,
    ...data,
    images: data.images || (data.image ? [data.image] : []),
    ...normalizePriceVariants(data),
    stock: data.stock !== undefined ? data.stock : data.quantity || 0,
  };
}

/**
 * One product, fresh, for the cart and the quick view (browser only). The
 * server reads through lib/server/productStore.
 */
export async function getProductById(productId) {
  try {
    const res = await fetch(`/api/products?id=${encodeURIComponent(productId)}`, { cache: "no-store" });
    if (res.status === 404) return { data: null, error: new Error("Product not found") };
    if (!res.ok) throw new Error(`product request failed: ${res.status}`);
    return { data: (await res.json()).product, error: null };
  } catch (error) {
    console.error("Error fetching product:", error);
    return { data: null, error };
  }
}

/**
 * Search products by query (browser; the server matches in lib/server/catalogue)
 */
export async function searchProducts(searchQuery, filters = {}) {
  try {
    if (!searchQuery || searchQuery.trim().length < 2) {
      return { data: [], error: null };
    }
    let found = await fetchCards({ q: searchQuery.toLowerCase().trim() });
    const wanted = filters.category ? slugToCategoryName(filters.category) || filters.category : null;
    if (wanted) found = found.filter((p) => p.category === wanted);
    if (filters.inStock) found = found.filter((p) => p.stock_status === "in_stock");
    return { data: found, error: null };
  } catch (error) {
    console.error("Error searching products:", error);
    return { data: [], error };
  }
}

/**
 * Get search suggestions
 */
export async function getSearchSuggestions(searchQuery, limitCount = 5) {
  try {
    if (!searchQuery || searchQuery.trim().length < 2) {
      return { data: [], error: null };
    }

    const searchTerm = searchQuery.toLowerCase().trim();

    const docs = await productDocs();

    const suggestions = new Set();

    docs.forEach((doc) => {
      const data = doc.data();

      // Add matching product names
      if (data.name?.toLowerCase().includes(searchTerm)) {
        suggestions.add(data.name);
      }

      // Add matching categories
      if (data.category?.toLowerCase().includes(searchTerm)) {
        suggestions.add(data.category);
      }

      // Add matching subcategories
      data.subcategories?.forEach((sub) => {
        if (sub?.toLowerCase().includes(searchTerm)) {
          suggestions.add(sub);
        }
      });

      // Add matching tags
      data.tags?.forEach((tag) => {
        if (tag?.toLowerCase().includes(searchTerm)) {
          suggestions.add(tag);
        }
      });

      // Add matching search keywords
      data.searchKeywords?.forEach((keyword) => {
        if (keyword?.includes(searchTerm)) {
          // Try to capitalize first letter for better display
          const displayKeyword =
            keyword.charAt(0).toUpperCase() + keyword.slice(1);
          suggestions.add(displayKeyword);
        }
      });
    });

    return {
      data: Array.from(suggestions).slice(0, limitCount),
      error: null,
    };
  } catch (error) {
    console.error("Error getting suggestions:", error);
    return { data: [], error };
  }
}

/**
 * Get all categories with subcategories extracted from products
 */
const normalizeLocalMediaUrl = (url) => {
  if (typeof url !== "string") return url;
  return (
    url
      .replace(
        /^(\/(?:categories|subcategories|pages|sections|icons|blog\d+|team|testimonials)\/.+?)\.(?:png|jpe?g)$/i,
        "$1.webp"
      )
      // page hero files have no spaces; a stored "Plant CarePageMobile" would 404
      .replace(/^\/categories\/[^/]*Page(?:Mobile|Desktop)\.webp$/i, (path) => path.replace(/\s+/g, ""))
  );
};

const normalizeCategoryMedia = (cat) => {
  if (!cat || typeof cat !== "object") return cat;
  const imageUrl = cat.imageUrl
    ? {
        ...cat.imageUrl,
        ...(cat.imageUrl.desktop ? { desktop: normalizeLocalMediaUrl(cat.imageUrl.desktop) } : {}),
        ...(cat.imageUrl.mobile ? { mobile: normalizeLocalMediaUrl(cat.imageUrl.mobile) } : {}),
      }
    : cat.imageUrl;
  const subcategories = Array.isArray(cat.subcategories)
    ? cat.subcategories.map((sub) => normalizeCategoryMedia(sub))
    : cat.subcategories;
  return { ...cat, imageUrl, subcategories };
};

export async function getCategories() {
  try {
    // Fetch categories with their subcategories already stored in Firestore
    const docs = await cached("categories", async () => {
      const { db, collection, getDocs } = await sdk();
      return (await getDocs(collection(db, "categories"))).docs;
    });
    const categories = docs.map((doc) =>
      normalizeCategoryMedia({
        id: doc.id,
        ...serializeTimestamps(doc.data()),
      })
    );

    return { data: categories, error: null };
  } catch (error) {
    console.error("Error fetching categories:", error);
    return { data: [], error };
  }
}

/**
 * Get related products by category
 */
export async function getRelatedProducts(category, productId, limitCount = 6) {
  try {
    const docs = (await productDocs(category)).slice(0, limitCount + 5); // extra, to drop the current product

    let products = docs
      .map((doc) => {
        const raw = serializeTimestamps(doc.data());
        const priceNorm = normalizePriceVariants(raw);
        const customFlag =
          Boolean(raw.priceOnCustomization) ||
          (typeof raw.Price === "string" && raw.Price.toLowerCase().includes("custom")) ||
          priceNorm.price === 0;
        return {
          id: doc.id,
          ...raw,
          images: raw.images || (raw.image ? [raw.image] : []),
          price: priceNorm.price || 0,
          variants: priceNorm.variants,
          priceOnCustomization: customFlag,
          stock: raw.stock !== undefined ? raw.stock : raw.quantity || 0,
        };
      })
      .filter((p) => p.id !== productId) // Exclude current product
      .slice(0, limitCount);

    return { data: products, error: null };
  } catch (error) {
    console.error("Error fetching related products:", error);
    return { data: [], error };
  }
}

/**
 * Get price range for products (optionally filtered by category and subcategory)
 * Uses simplified query to avoid complex indexes
 */
export async function getPriceRange(category = null, subcategory = null) {
  try {
    const docs = await productDocs(category);

    if (!docs.length) {
      return { data: { min: 0, max: 10000 }, error: null };
    }

    let products = docs.map((doc) => {
      const raw = serializeTimestamps(doc.data());
      const priceNorm = normalizePriceVariants(raw);
      return {
        id: doc.id,
        ...raw,
        images: raw.images || (raw.image ? [raw.image] : []),
        price: priceNorm.price || 0,
        variants: priceNorm.variants,
        stock: raw.stock !== undefined ? raw.stock : raw.quantity || 0,
      };
    });

    // Filter by subcategory client-side if needed
    if (subcategory) {
      products = products.filter((p) => {
        if (p.subcategories && Array.isArray(p.subcategories)) {
          return p.subcategories.some(
            (sub) =>
              sub.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and") ===
              subcategory,
          );
        }
        return false;
      });
    }

    if (products.length === 0) {
      return { data: { min: 0, max: 10000 }, error: null };
    }

    const prices = products
      .map((p) => p.price || 0)
      .filter((price) => price > 0);

    if (prices.length === 0) {
      return { data: { min: 0, max: 10000 }, error: null };
    }

    return {
      data: {
        min: Math.min(...prices),
        max: Math.max(...prices),
      },
      error: null,
    };
  } catch (error) {
    console.error("Error fetching price range:", error);
    return { data: { min: 0, max: 10000 }, error };
  }
}

/**
 * Convert category slug to category name
 * Firestore stores category names with proper casing (e.g., "Plants")
 * URLs use slugs (e.g., "plants")
 */
export function slugToCategoryName(slug) {
  if (!slug) return null;

  const mapping = {
    plants: "Plants",
    seeds: "Seeds",
    planters: "Planters",
    "plant-care": "Plant Care",
    decor: "Decor",
    accessories: "Accessories",
  };

  return mapping[slug.toLowerCase()] || slug;
}
