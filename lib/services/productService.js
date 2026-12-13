/**
 * Firestore Product Service
 *
 * Handles all product-related operations with Firestore including:
 * - Fetching products with filters, sorting, pagination
 * - Search functionality
 * - Product reviews
 * - Featured products
 */

import { normalizePriceVariants } from "../productPricing.js";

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

function productDocs(category = null) {
  return cached(`products:${category || "*"}`, async () => {
    const { db, collection, getDocs, query, where } = await sdk();
    const all = collection(db, "products");
    const snapshot = await getDocs(category ? query(all, where("category", "==", category)) : all);
    return snapshot.docs;
  });
}

/**
 * Serialize Firebase Timestamp objects to ISO strings for Redux compatibility
 */
function serializeTimestamps(data) {
  if (!data) return data;

  const serialized = { ...data };

  // Convert Timestamp objects to ISO strings
  if (serialized.created_at?.toDate) {
    serialized.created_at = serialized.created_at.toDate().toISOString();
  }
  if (serialized.updated_at?.toDate) {
    serialized.updated_at = serialized.updated_at.toDate().toISOString();
  }
  if (serialized.createdAt?.toDate) {
    serialized.createdAt = serialized.createdAt.toDate().toISOString();
  }
  if (serialized.updatedAt?.toDate) {
    serialized.updatedAt = serialized.updatedAt.toDate().toISOString();
  }

  return serialized;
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
  inStock = null,
} = {}) {
  try {
    // One query (by category when given); everything else is filtered here
    const docs = await productDocs(category);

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

    // Client-side filtering
    if (subcategory) {
      products = products.filter((p) => {
        // Slugify comparison since products store original names but URL has slugs
        if (p.subcategory === subcategory) return true;
        if (p.subcategories && Array.isArray(p.subcategories)) {
          return p.subcategories.some(
            (sub) =>
              sub.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and") ===
              subcategory,
          );
        }
        if (p.subcategories === subcategory) return true;
        return false;
      });
    }

    if (featured !== null) {
      products = products.filter((p) => p.featured === featured);
    }

    if (inStock === true) {
      products = products.filter((p) => p.stock_status === "in_stock");
    }

    if (priceRange) {
      products = products.filter((p) => {
        const price = p.price || p.priceValue || 0;
        if (priceRange.min !== undefined && price < priceRange.min)
          return false;
        if (priceRange.max !== undefined && price > priceRange.max)
          return false;
        return true;
      });
    }

    // Client-side sorting
    products.sort((a, b) => {
      switch (sortBy) {
        case "price-asc":
          return (
            (a.price || a.priceValue || 0) - (b.price || b.priceValue || 0)
          );
        case "price-desc":
          return (
            (b.price || b.priceValue || 0) - (a.price || a.priceValue || 0)
          );
        case "rating":
          return (b.rating || 0) - (a.rating || 0);
        case "featured":
          if (b.featured !== a.featured) return b.featured ? 1 : -1;
          return (b.rating || 0) - (a.rating || 0);
        case "newest":
        default: {
          const toMs = (v) => (typeof v?.toMillis === "function" ? v.toMillis() : typeof v === "string" ? Date.parse(v) || 0 : Number(v) || 0);
          const aTime = toMs(a.createdAt) || toMs(a.created_at);
          const bTime = toMs(b.createdAt) || toMs(b.created_at);
          return bTime - aTime;
        }
      }
    });

    // Apply pagination using page offset
    const startIndex = Math.max(0, (page - 1) * pageSize);
    const paginatedProducts = products.slice(startIndex, startIndex + pageSize);
    const totalCount = products.length;

    return {
      data: paginatedProducts,
      total: totalCount,
      hasMore: startIndex + pageSize < totalCount,
      error: null,
    };
  } catch (error) {
    console.error("Error fetching products:", error);
    return { data: [], hasMore: false, error };
  }
}

/**
 * Get single product by ID
 */
export async function getProductById(productId) {
  try {
    const { db, doc, getDoc } = await sdk();
    const docRef = doc(db, "products", productId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const rawData = docSnap.data();
      const serializedData = serializeTimestamps(rawData);

      // Normalize product data to ensure consistent structure
      const productData = {
        id: docSnap.id,
        ...serializedData,
        // Ensure images is always an array
        images:
          serializedData.images ||
          (serializedData.image ? [serializedData.image] : []),
        // Normalize price and variants
        ...normalizePriceVariants(serializedData),
        // Ensure stock/quantity is set
        stock:
          serializedData.stock !== undefined
            ? serializedData.stock
            : serializedData.quantity || 0,
      };

      return {
        data: productData,
        error: null,
      };
    } else {
      return { data: null, error: new Error("Product not found") };
    }
  } catch (error) {
    console.error("Error fetching product:", error);
    return { data: null, error };
  }
}

/**
 * Get product by slug
 */
export async function getProductBySlug(slug) {
  try {
    const { db, collection, getDocs, limit, query, where } = await sdk();
    const q = query(
      collection(db, "products"),
      where("slug", "==", slug),
      limit(1),
    );
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      const rawData = doc.data();
      const serializedData = serializeTimestamps(rawData);
      const priceNorm = normalizePriceVariants(serializedData);

      // Normalize product data to ensure consistent structure
      const productData = {
        id: doc.id,
        ...serializedData,
        // Ensure images is always an array
        images:
          serializedData.images ||
          (serializedData.image ? [serializedData.image] : []),
        // Normalized price and variants
        price: priceNorm.price || 0,
        variants: priceNorm.variants,
        // Ensure stock/quantity is set
        stock:
          serializedData.stock !== undefined
            ? serializedData.stock
            : serializedData.quantity || 0,
      };

      return {
        data: productData,
        error: null,
      };
    } else {
      return { data: null, error: new Error("Product not found") };
    }
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    return { data: null, error };
  }
}

/**
 * Search products by query
 * Uses searchKeywords array for matching
 */
export async function searchProducts(searchQuery, filters = {}) {
  try {
    if (!searchQuery || searchQuery.trim().length < 2) {
      return { data: [], error: null };
    }

    const searchTerm = searchQuery.toLowerCase().trim();

    // Get all products (we'll filter client-side due to Firestore limitations)
    // For production, use Algolia or Typesense for better search
    const category = filters.category ? slugToCategoryName(filters.category) || filters.category : null;
    let docs = await productDocs(category);
    if (filters.inStock) {
      docs = docs.filter((doc) => doc.data().stock_status === "in_stock");
    }

    // Client-side search through searchKeywords array
    const allProducts = docs.map((doc) => {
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
    });

    const results = allProducts.filter((product) => {
      // Check if search term matches any keyword
      const matchesKeyword = product.searchKeywords?.some((keyword) =>
        typeof keyword === "string" && keyword.toLowerCase().includes(searchTerm),
      );

      // Also check name and description directly
      const matchesName = product.name?.toLowerCase().includes(searchTerm);
      const matchesDesc = product.description
        ?.toLowerCase()
        .includes(searchTerm);

      // Check category and subcategories
      const matchesCategory = product.category
        ?.toLowerCase()
        .includes(searchTerm);
      const matchesSubcategory = product.subcategories?.some((sub) =>
        sub?.toLowerCase().includes(searchTerm),
      );

      // Check tags
      const matchesTags = product.tags?.some((tag) =>
        tag?.toLowerCase().includes(searchTerm),
      );

      return (
        matchesKeyword ||
        matchesName ||
        matchesDesc ||
        matchesCategory ||
        matchesSubcategory ||
        matchesTags
      );
    });

    // Sort by relevance (exact name matches first)
    results.sort((a, b) => {
      const aExactMatch = a.name.toLowerCase() === searchTerm;
      const bExactMatch = b.name.toLowerCase() === searchTerm;

      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;

      // Then by rating
      return (b.rating || 0) - (a.rating || 0);
    });

    return { data: results, error: null };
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
 * Get featured products
 */
export async function getFeaturedProducts(count = 8) {
  try {
    const { db, collection, getDocs, limit, orderBy, query, where } = await sdk();
    const q = query(
      collection(db, "products"),
      where("featured", "==", true),
      orderBy("rating", "desc"),
      limit(count),
    );

    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((doc) => {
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

    return { data: products, error: null };
  } catch (error) {
    console.error("Error fetching featured products:", error);
    return { data: [], error };
  }
}

/**
 * Add review to product
 */
export async function addProductReview(productId, review) {
  try {
    const { db, addDoc, collection, doc, getDoc, Timestamp, updateDoc } = await sdk();
    const reviewData = {
      ...review,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    // Add review to reviews subcollection
    const reviewRef = await addDoc(
      collection(db, "products", productId, "reviews"),
      reviewData,
    );

    // Update product rating and review count
    const productRef = doc(db, "products", productId);
    const productSnap = await getDoc(productRef);

    if (productSnap.exists()) {
      const product = productSnap.data();
      const currentRating = product.rating || 0;
      const currentCount = product.review_count || 0;

      const newCount = currentCount + 1;
      const newRating =
        (currentRating * currentCount + review.rating) / newCount;

      await updateDoc(productRef, {
        rating: newRating,
        review_count: newCount,
        updatedAt: Timestamp.now(),
      });
    }

    cache.clear();
    return { data: { id: reviewRef.id, ...reviewData }, error: null };
  } catch (error) {
    console.error("Error adding review:", error);
    return { data: null, error };
  }
}

/**
 * Get product reviews
 */
export async function getProductReviews(productId, limitCount = 10) {
  try {
    const { db, collection, getDocs, limit, orderBy, query } = await sdk();
    const q = query(
      collection(db, "products", productId, "reviews"),
      orderBy("createdAt", "desc"),
      limit(limitCount),
    );

    const snapshot = await getDocs(q);
    const reviews = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...serializeTimestamps(doc.data()),
    }));

    return { data: reviews, error: null };
  } catch (error) {
    console.error("Error fetching reviews:", error);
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
