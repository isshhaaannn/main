// Import from Firestore service
import {
  getProducts as getProductsFromDataSource,
  getProductBySlug as getProductBySlugFromDataSource,
  getRelatedProducts as getRelatedProductsFromDataSource,
  searchProducts as searchProductsFromDataSource,
  getPriceRange as getPriceRangeFromDataSource,
  slugToCategoryName,
} from "./services/productService";

// Alternative: Import from JSON data source (comment out the above and uncomment below to use JSON)
// import {
//   getProducts as getProductsFromDataSource,
//   getProductBySlug as getProductBySlugFromDataSource,
//   getRelatedProducts as getRelatedProductsFromDataSource,
//   searchProducts as searchProductsFromDataSource,
//   getPriceRange as getPriceRangeFromDataSource,
//   slugToCategoryName,
// } from "./productDataSource";

/**
 * Fetch all products with optional filters
 * @param {Object} options - Filter options
 * @returns {Promise<Object>} Products data with pagination
 */
export async function getProducts(options = {}) {
  const {
    category = null,
    subcategory = null,
    minPrice = null,
    maxPrice = null,
    inStock = null,
    sortBy = "newest",
    sortOrder = "desc",
    page = 1,
    limit = 12,
    featured = null,
    new_arrival = null,
    searchQuery = null,
  } = options;

  // Virtual Plant Doctor product
  const PLANT_DOCTOR_PRODUCT = {
    id: "plant-doctor",
    name: "Plant Doctor - Expert Consultation",
    slug: "plant-doctor",
    category: "Plant Care",
    subcategory: "plant care",
    price: 49,
    description:
      "Book a 30-minute expert plant consultation. Get personalized diagnosis, care plan and recommendations.",
    images: ["/PlantDoctorDesktop/(1).webp"],
    stock: 1000,
    rating: 5,
    reviews: 0,
    created_at: new Date("2024-01-01"),
  };

  // Map old sortBy values to new ones
  const sortByMapping = {
    created_at: "newest",
    price: sortOrder === "asc" ? "price-asc" : "price-desc",
    rating: "rating",
    name: "newest",
  };

  const mappedSortBy = sortByMapping[sortBy] || sortBy;

  // Convert category slug to name (e.g., "plants" -> "Plants")
  const categoryName = category ? slugToCategoryName(category) : null;

  // Build price range if min/max specified
  const priceRange =
    minPrice !== null || maxPrice !== null
      ? { min: minPrice, max: maxPrice }
      : null;

  // If search query is provided, use search instead
  if (searchQuery && searchQuery.trim()) {
    const searchResult = await searchProductsFromDataSource(searchQuery, {
      category: categoryName,
      pageSize: limit,
    });

    let searchProducts = searchResult.data || [];

    // Add Plant Doctor if search matches
    if (
      searchQuery.toLowerCase().includes("doctor") ||
      searchQuery.toLowerCase().includes("consultation")
    ) {
      searchProducts.push(PLANT_DOCTOR_PRODUCT);
    }

    // Apply price filter client-side on search results
    if (priceRange) {
      searchProducts = searchProducts.filter((p) => {
        const price = p.price || 0;
        return (
          (priceRange.min === null || price >= priceRange.min) &&
          (priceRange.max === null || price <= priceRange.max)
        );
      });
    }

    // Apply inStock filter
    if (inStock) {
      searchProducts = searchProducts.filter(
        (p) => (p.stock || p.quantity || 0) > 0,
      );
    }

    const total = searchProducts.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const paginatedProducts = searchProducts.slice(
      startIndex,
      startIndex + limit,
    );

    return {
      products: paginatedProducts,
      total,
      page,
      limit,
      totalPages: totalPages || 1,
    };
  }

  const result = await getProductsFromDataSource({
    category: categoryName,
    subcategory,
    priceRange,
    sortBy: mappedSortBy,
    page: 1,
    pageSize: 1000, // Fetch all products without pagination at service level
    featured,
    newArrival: new_arrival,
    // Default to showing all products; only filter when explicitly requested
    inStock: inStock === null ? null : inStock,
  });

  let products = result.data || [];

  // Add Plant Doctor to Plant Care subcategory
  if (subcategory && subcategory.toLowerCase() === "plant care") {
    products = [PLANT_DOCTOR_PRODUCT, ...products];
  }

  // Apply price filter if set
  if (priceRange) {
    products = products.filter((p) => {
      const price = p.price || 0;
      return (
        (priceRange.min === null || price >= priceRange.min) &&
        (priceRange.max === null || price <= priceRange.max)
      );
    });
  }

  // Apply inStock filter
  if (inStock) {
    products = products.filter((p) => (p.stock || p.quantity || 0) > 0);
  }

  // Calculate proper pagination - count the filtered products as the total
  const totalProducts = products.length || 0;
  const totalPages = Math.ceil(totalProducts / limit);

  // Apply pagination
  const startIndex = (page - 1) * limit;
  const paginatedProducts = products.slice(startIndex, startIndex + limit);

  // Return in the format expected by existing code
  return {
    products: paginatedProducts,
    total: totalProducts,
    page,
    limit,
    totalPages: totalPages || 1,
  };
}

/**
 * Fetch a single product by slug
 * @param {string} slug - Product slug
 * @returns {Promise<Object|null>} Product object or null
 */
export async function getProductBySlug(slug) {
  const result = await getProductBySlugFromDataSource(slug);
  return result.data || null;
}

/**
 * Fetch related products by category
 * @param {string} category - Product category
 * @param {string} productId - Current product ID to exclude
 * @param {number} limit - Number of products to fetch
 * @returns {Promise<Array>} Array of related products
 */
export async function getRelatedProducts(category, productId, limit = 6) {
  const result = await getRelatedProductsFromDataSource(
    category,
    productId,
    limit,
  );
  return result.data || [];
}

/**
 * Fetch reviews for a product
 * @param {number} productId - Product ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Reviews data with pagination
 */
export async function getProductReviews(productId, options = {}) {
  // Return empty reviews for now
  return {
    reviews: [],
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  };
}

/**
 * Submit a product review
 * @param {Object} reviewData - Review data
 * @returns {Promise<Object|null>} Created review or null
 */
export async function submitReview(reviewData) {
  // Return null for now (reviews will be enabled with Firebase integration)
  console.log("Review submission will be enabled with Firebase integration");
  return null;
}

/**
 * Get average rating breakdown for a product
 * @param {number} productId - Product ID
 * @returns {Promise<Object>} Rating breakdown
 */
export async function getRatingBreakdown(productId) {
  // Return empty breakdown for now
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

/**
 * Search products by name or description
 * @param {string} searchTerm - Search term
 * @param {Object} options - Additional filter options
 * @returns {Promise<Object>} Search results
 */
export async function searchProducts(searchTerm, options = {}) {
  const { category = null, page = 1, limit = 12 } = options;

  const result = await searchProductsFromDataSource(searchTerm, {
    category,
    pageSize: limit,
  });

  return {
    products: result.data || [],
    total: result.data?.length || 0,
    page,
    limit,
    totalPages: result.hasMore ? page + 1 : page,
  };
}

/**
 * Get price range for products (optionally filtered by category and subcategory)
 * @param {string|null} category - Optional category filter (slug or name)
 * @param {string|null} subcategory - Optional subcategory filter
 * @returns {Promise<Object>} Min and max prices
 */
export async function getPriceRange(category = null, subcategory = null) {
  // Convert category slug to name if provided
  const categoryName = category ? slugToCategoryName(category) : null;
  const result = await getPriceRangeFromDataSource(categoryName, subcategory);
  return result.data || { min: 0, max: 10000 };
}
