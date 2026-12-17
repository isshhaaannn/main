import Topbar from "@/components/general/Topbar";
import Navbar from "@/components/general/Navbar";
import Footer from "@/components/general/Footer";

export const metadata = {
  title: "Premium Plant Collection",
  description: "Rare and premium plants hand-picked by Vriksh Valley, delivered across India.",
  alternates: { canonical: "/premium-collection" },
};

export default function PremiumCollectionLayout({ children }) {
  return (
    <>
      <Topbar />
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
