import Link from "next/link";
import Navbar from "@/components/general/Navbar";
import Footer from "@/components/general/Footer";
import QuietHero from "@/components/flora/QuietHero";

const PLACES = [
  { label: "Plants", href: "/category/plants" },
  { label: "All products", href: "/products" },
  { label: "Questions", href: "/faqs" },
  { label: "Contact us", href: "/contact-us" },
];

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="quiet">
        <QuietHero title="Nothing grows here" subtitle="This page does not exist, or it has moved." still="stone" index={PLACES}>
          <p className="quiet-hero__go"><Link href="/" className="bracket">Back to the shop</Link></p>
        </QuietHero>
      </main>
      <Footer />
    </>
  );
}
