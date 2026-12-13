/**
 * One copy of the catalogue for all visitors, kept in Next's data cache.
 *
 * The database is read at most once every 15 minutes, however many people are
 * shopping: about 36,000 reads a day at most for 379 products, inside the free
 * 50,000. Prices and stock shown from here can therefore be about 20 minutes old
 * (the CDN adds five); the cart and checkout always price from the database.
 */
import { unstable_cache } from "next/cache";
import { PAGE_SIZE, looseMatch, searchText, selectProducts, toCard } from "@/lib/catalogue";
import { slugToCategoryName } from "@/lib/services/productService";

const readCatalogue = unstable_cache(
  async () => {
    const { db, collection, getDocs } = await import("@/lib/firestore");
    const snapshot = await getDocs(collection(db, "products"));
    // An unreachable database can answer with nothing: never cache that.
    if (snapshot.empty) throw new Error("catalogue came back empty");
    return snapshot.docs.map((doc) => {
      const record = { id: doc.id, ...doc.data() };
      return { card: toCard(record), text: searchText(record) };
    });
  },
  ["catalogue-v1"],
  { revalidate: 900, tags: ["catalogue"] }
);

/** Every product as a card. */
export async function getCards() {
  return (await readCatalogue()).map((entry) => entry.card);
}

/**
 * The first page of a listing, for the server to put in the HTML. Null when the
 * catalogue cannot be read: the browser then loads the list itself.
 */
export async function listingData({ category = null, subcategory = null } = {}) {
  try {
    let cards = await getCards();
    if (category) cards = cards.filter((p) => p.category === slugToCategoryName(category));
    const { data, total } = selectProducts(cards, { subcategory, pageSize: PAGE_SIZE });
    if (!total) return null;
    const prices = selectProducts(cards, { subcategory, pageSize: cards.length }).data.map((p) => p.price || 0);
    return {
      products: data,
      total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      maxPrice: Math.ceil(Math.max(0, ...prices)) || 10000,
    };
  } catch (error) {
    console.error("listing error:", error.message);
    return null;
  }
}

/** Cards whose name, description, category or keywords contain `term`. */
export async function searchCards(term) {
  const needle = term.toLowerCase().trim();
  const all = await readCatalogue();
  let matches = all.filter((e) => e.text.includes(needle));
  // nothing exact: forgive a typo or an everyday synonym
  if (!matches.length) matches = all.filter((e) => looseMatch(e.text, needle));
  const found = matches.map((e) => e.card);
  return found.sort((a, b) => {
    const exact = (p) => (p.name?.toLowerCase() === needle ? 1 : 0);
    return exact(b) - exact(a) || (b.rating || 0) - (a.rating || 0);
  });
}
