import Topbar from "@/components/general/Topbar";
import Navbar from "@/components/general/Navbar";
import Footer from "@/components/general/Footer";
import WhatsAppButton from "@/components/general/WhatsAppButton";

export const metadata = {
  alternates: { canonical: "/shipping-policies" },
  title: "Shipping Policies - Delivery Information",
  description:
    "Learn about our plant shipping policies, delivery timelines, packaging methods, and shipping charges. Safe and secure plant delivery across India.",
  keywords: [
    "plant delivery",
    "shipping policy",
    "plant packaging",
    "delivery charges",
    "plant shipping",
  ],
  openGraph: {
    title: "Shipping Policies - Safe Plant Delivery",
    description:
      "Secure plant packaging and timely delivery. Check our shipping policies and delivery information.",
    url: "https://www.vrikshvalley.com/shipping-policies",
  },
};

export default function ShippingPoliciesLayout({ children }) {
  return (
    <>
      <Topbar />
      <Navbar />
      {children}
      <Footer />
      <WhatsAppButton />
    </>
  );
}
