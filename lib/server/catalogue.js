/**
 * One copy of the catalogue for all visitors, kept in Next's data cache.
 *
 * The database is read at most once every 15 minutes, however many people are
 * shopping: about 36,000 reads a day at most for 379 products, inside the free
 * 50,000. Prices and stock shown from here can therefore be about 20 minutes old
 * (the CDN adds five); the cart and checkout always price from the database.
 */
import { unstable_cache } from "next/cache";
import { searchText, toCard } from "@/lib/catalogue";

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

/** Cards whose name, description, category or keywords contain `term`. */
export async function searchCards(term) {
  const needle = term.toLowerCase().trim();
  const found = (await readCatalogue()).filter((e) => e.text.includes(needle)).map((e) => e.card);
  return found.sort((a, b) => {
    const exact = (p) => (p.name?.toLowerCase() === needle ? 1 : 0);
    return exact(b) - exact(a) || (b.rating || 0) - (a.rating || 0);
  });
}
