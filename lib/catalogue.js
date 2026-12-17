/**
 * The product list as listing pages need it, shared by the browser and the
 * server so both pick and sort products the same way.
 */
import { normalizeProductRecord } from "./productPricing.js";
import { parseCareDetails } from "./productCare.js";

const DESCRIPTION_CHARS = 240;

/** Products on one listing page: ten rows of three. */
export const PAGE_SIZE = 30;

/** Firestore timestamps to ISO strings, so records are plain JSON. */
export function serializeTimestamps(data) {
  if (!data) return data;
  const serialized = { ...data };
  for (const key of ["created_at", "updated_at", "createdAt", "updatedAt"]) {
    if (serialized[key]?.toDate) serialized[key] = serialized[key].toDate().toISOString();
  }
  return serialized;
}

// Everything a card, a filter or a sort reads. Long text stays on the product page.
const CARD_FIELDS = [
  "id", "name", "slug", "price", "variants", "category", "subcategory", "subcategories",
  "stock", "stock_status", "priceOnCustomization", "featured", "new_arrivals", "rating",
  "created_at", "createdAt", "updated_at", "sizes", "size", "color", "colors", "petFriendly",
  "maintenanceLevel", "mrp", "compareAtPrice", "originalPrice", "tags", "type", "productType",
  "searchKeywords",
];

/** A catalogue record cut down to a card: about an eighth of the full record. */
export function toCard(record) {
  const product = normalizeProductRecord(serializeTimestamps(record));
  const card = {};
  for (const key of CARD_FIELDS) if (product[key] !== undefined) card[key] = product[key];
  card.images = (product.images || []).slice(0, 2);
  if (product.description) card.description = String(product.description).slice(0, DESCRIPTION_CHARS);
  const light = parseCareDetails(product.additionalDetails).find((r) => r.key === "light")?.value || product.light;
  if (light) card.light = light;
  return card;
}

/** The text a search runs over, taken from the full record. */
export function searchText(record) {
  return [
    record.name,
    record.description,
    record.category,
    ...(record.subcategories || []),
    ...(record.tags || []),
    ...(record.searchKeywords || []),
  ]
    .filter((v) => typeof v === "string")
    .join("\n")
    .toLowerCase();
}

const SYNONYMS = {
  pot: ["planter"],
  planter: ["pot"],
  fertiliser: ["fertilizer"],
  manure: ["compost"],
  sansevieria: ["snake plant"],
  // Hindi words shoppers type in English letters
  khad: ["fertilizer", "compost", "manure"],
  gamla: ["planter"],
  gamle: ["planter"],
  mitti: ["potting mix", "soil"],
  beej: ["seed"],
  phool: ["flowering"],
  phal: ["fruiting"],
  gulab: ["rose"],
  genda: ["marigold"],
  chameli: ["jasmine"],
  mogra: ["jasmine"],
  pudina: ["mint"],
  dhaniya: ["coriander"],
  mirch: ["chilli", "chili"],
  tamatar: ["tomato"],
  nimbu: ["lemon"],
  soil: ["potting mix"],
};

/** Are two words the same but for one letter added, dropped, changed or swapped? */
function oneEditApart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

/** Every word of the search is there, allowing for one typo (in longer words) or a synonym. */
export function looseMatch(text, needle) {
  const words = text.split(/[^a-z0-9]+/);
  return needle
    .split(/\s+/)
    .filter(Boolean)
    .every(
      (term) =>
        text.includes(term) ||
        (SYNONYMS[term] || []).some((s) => text.includes(s)) ||
        (term.length >= 5 && words.some((w) => oneEditApart(term, w)))
    );
}

const timeOf = (v) =>
  typeof v?.toMillis === "function" ? v.toMillis() : typeof v === "string" ? Date.parse(v) || 0 : Number(v) || 0;

const SORTS = {
  "price-asc": (a, b) => (a.price || 0) - (b.price || 0),
  "price-desc": (a, b) => (b.price || 0) - (a.price || 0),
  rating: (a, b) => (b.rating || 0) - (a.rating || 0),
  featured: (a, b) =>
    b.featured !== a.featured ? (b.featured ? 1 : -1) : (b.rating || 0) - (a.rating || 0),
  newest: (a, b) =>
    (timeOf(b.createdAt) || timeOf(b.created_at)) - (timeOf(a.createdAt) || timeOf(a.created_at)),
};

/** Filter, sort and page a product list. */
export function selectProducts(
  list,
  {
    subcategory = null,
    priceRange = null,
    sortBy = "newest",
    pageSize = 20,
    page = 1,
    featured = null,
    newArrival = null,
    inStock = null,
  } = {}
) {
  let products = list.filter((p) => {
    // products store names, the address holds a slug
    if (
      subcategory &&
      p.subcategory !== subcategory &&
      !(Array.isArray(p.subcategories)
        ? p.subcategories.some((sub) => sub.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and") === subcategory)
        : p.subcategories === subcategory)
    )
      return false;
    if (featured !== null && p.featured !== featured) return false;
    if (newArrival && p.new_arrivals !== true) return false;
    if (inStock === true && p.stock_status !== "in_stock") return false;
    if (priceRange) {
      const price = p.price || p.priceValue || 0;
      if (priceRange.min != null && price < priceRange.min) return false;
      if (priceRange.max != null && price > priceRange.max) return false;
    }
    return true;
  });

  products = [...products].sort(SORTS[sortBy] || SORTS.newest);
  const start = Math.max(0, (page - 1) * pageSize);
  return {
    data: products.slice(start, start + pageSize),
    total: products.length,
    hasMore: start + pageSize < products.length,
  };
}

/** The three product rows on the home page. */
export const HOME_SHELVES = {
  featured: { featured: true, pageSize: 8 },
  newArrivals: { newArrival: true, pageSize: 12 },
  premium: { priceRange: { min: 500 }, sortBy: "price-desc", pageSize: 8 },
};
