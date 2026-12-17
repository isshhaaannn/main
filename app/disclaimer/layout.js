import Topbar from "@/components/general/Topbar";
import Navbar from "@/components/general/Navbar";
import Footer from "@/components/general/Footer";

export const metadata = {
  alternates: { canonical: "/disclaimer" },
  title: "Disclaimer - Important Information",
  description:
    "Important disclaimer information about Vriksh Valley products, services, and website content.",
  keywords: ["disclaimer", "legal notice", "product information", "liability"],
  openGraph: {
    title: "Disclaimer - Vriksh Valley",
    description: "Important disclaimer and legal information.",
    url: "https://www.vrikshvalley.com/disclaimer",
  },
};

export default function DisclaimerLayout({ children }) {
  return (
    <>
      <Topbar />
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
