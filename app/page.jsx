import Navbar from "@/components/general/Navbar";
import Footer from "@/components/general/Footer";
import WhatsAppButton from "@/components/general/WhatsAppButton";
import OfferCountdown from "@/components/general/OfferCountdown";
import Valley from "@/components/flora/Valley";
import { PlateShelf, NightHouse, Journal, Visit } from "@/components/flora/Sections";
import { getCards } from "@/lib/server/catalogue";
import { loadOffers } from "@/lib/server/offersStore";
import { HOME_SHELVES, selectProducts } from "@/lib/catalogue";

// Canonical for the homepage only (not inherited by other routes).
export const metadata = {
  alternates: { canonical: "/" },
};

// The product rows are part of the page, refreshed every 5 minutes.
export const revalidate = 300;

const SECTIONS = [
  ["Plants", "plants"],
  ["Seeds", "seeds"],
  ["Planters", "planters"],
  ["Plant Care", "plant-care"],
  ["Decor", "decor"],
  ["Accessories", "accessories"],
];

export default async function Home() {
  const [cards] = await Promise.all([getCards().catch(() => []), loadOffers()]);
  const shelf = (name) =>
    selectProducts(cards, HOME_SHELVES[name]).data;

  const categories = SECTIONS.map(([name, slug]) => ({
    name,
    slug,
    count: cards.filter((c) => c.category === name).length,
  }));
  const snake = cards.find((c) => c.slug === "snake-plant");

  return (
    <>
      <Navbar />
      <Valley categories={categories} hero={snake} total={cards.length} />

      <div className="home-sheet">
      <OfferCountdown />

      <PlateShelf
        id="featured"
        title="For a first shelf"
        note="The plants and pieces we would start with."
        href="/products"
        linkLabel="The whole catalogue"
        products={shelf("featured")}
      />

      <NightHouse />

      <PlateShelf
        id="new-arrivals"
        title="New this season"
        href="/products?filter=new-arrivals"
        linkLabel="All new arrivals"
        products={shelf("newArrivals")}
        strip
      />

      <PlateShelf
        id="premium"
        title="The premium collection"
        note="Larger specimens and statement planters."
        href="/premium-collection"
        linkLabel="See the collection"
        products={shelf("premium").slice(0, 4)}
      />

      <Journal />
      <Visit />

      <Footer />
      </div>
      <WhatsAppButton />
    </>
  );
}
