import { Libre_Caslon_Display, Libre_Caslon_Text, Geist } from "next/font/google";
import "../styles/globals.scss";
import "@/styles/flora/system.scss";
import "@/styles/flora/quiet.scss";
import "@/styles/flora/quiet-parts.scss";
import "@/styles/flora/reach.scss";
import "../styles/initialLoader.scss";
import Providers from "./providers";
import GlobalCartModal from "@/components/cart/GlobalCartModal";
import ToastContainer from "@/components/general/ToastContainer";
import ScrollToTop from "@/components/general/ScrollToTop";
import SkipLink from "@/components/general/SkipLink";
import PlantHelpNudge from "@/components/general/PlantHelpNudge";
import RevealObserver from "@/components/general/RevealObserver";
import Analytics from "@/components/general/Analytics";
import OffersSync from "@/components/general/OffersSync";
import { loadOffers } from "@/lib/server/offersStore";

// Runs before the first paint: decides whether the home intro plays (once per
// browser session, not with reduced motion) and reports when it has finished.
const caslonDisplay = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--font-caslon-display", display: "swap" });
const caslonText = Libre_Caslon_Text({ weight: ["400", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--font-caslon-text", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

// The old animated intro is retired with the 2026-12 redesign: the page itself is the opening.
const INTRO_SCRIPT = `(function () {
  document.documentElement.setAttribute('data-skip-intro', '1');
  return;
  var root = document.documentElement, seen = false;
  try { seen = sessionStorage.getItem('vv-intro-seen') === '1'; } catch (e) {}
  // a refresh plays it again; coming back to home inside the site does not
  var nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'reload') seen = false;
  if (location.pathname !== '/' || seen || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.setAttribute('data-skip-intro', '1');
    return;
  }
  root.setAttribute('data-initial-loader', '1');
  var timer = setTimeout(done, 6000);
  function ended(e) { if (e.animationName === 'vvIntroOut') done(); }
  function skip(e) { if (e.type === 'click' || e.key === 'Escape') done(); }
  function done() {
    clearTimeout(timer);
    removeEventListener('animationend', ended, true);
    removeEventListener('click', skip, true);
    removeEventListener('keydown', skip, true);
    root.setAttribute('data-skip-intro', '1');
    root.removeAttribute('data-initial-loader');
    try { sessionStorage.setItem('vv-intro-seen', '1'); } catch (e) {}
    dispatchEvent(new Event('vv:intro-done'));
  }
  addEventListener('animationend', ended, true);
  addEventListener('click', skip, true);
  addEventListener('keydown', skip, true);
})();`;

// Photos marked data-fade stay hidden until fully decoded (see CloudImage).
// Registered before any image is parsed, so it does not wait for React.
const IMAGE_SCRIPT = `(function () {
  function show(img) { img.setAttribute('data-ready', ''); }
  document.addEventListener('load', function (e) {
    var img = e.target;
    if (!img || !img.hasAttribute || !img.hasAttribute('data-fade')) return;
    if (img.decode) img.decode().then(function () { show(img); }, function () { show(img); });
    else show(img);
  }, true);
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img && img.hasAttribute && img.hasAttribute('data-fade')) show(img);
  }, true);
})();`;

// --seen: the height really visible, between the browser's bars. CSS units cannot give it: an
// iPhone's 100vh, and even its 100svh, reach behind Safari's address bar. Anything that must not
// be cut off at the bottom is sized with var(--seen). Typing and pinching do not count.
const SCREEN_SCRIPT = `(function () {
  var root = document.documentElement, h = 0, w = 0;
  function fit() {
    var v = window.visualViewport, a = document.activeElement;
    if (v && v.scale > 1.01) return;
    if (w === innerWidth && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var n = v && v.height ? Math.min(innerHeight, Math.round(v.height)) : innerHeight;
    if (!n || (h === n && w === innerWidth)) return;
    h = n; w = innerWidth;
    root.style.setProperty('--seen', h + 'px');
  }
  fit();
  ['resize', 'orientationchange', 'load', 'pageshow'].forEach(function (e) { addEventListener(e, fit); });
  addEventListener('focusout', function () { setTimeout(fit, 350); });
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  addEventListener('scrollend', fit); // iPhone Safari can report its bar late
})();`;

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#f2f0e9",
};

export const metadata = {
  metadataBase: new URL("https://www.vrikshvalley.com"),
  title: {
    default: "Vriksh Valley – Where Nature Meets Nurture",
    template: "%s | Vriksh Valley",
  },
  description:
    "Elevate your home with handpicked, specially curated greenery and artisanal planters, creating a tranquil, nature-inspired haven.",
  keywords: [
    "Vriksh Valley",
    "indoor plants",
    "succulents",
    "ceramic planters",
    "nature-inspired decor",
    "handcrafted planters",
    "buy plants online",
  ],
  authors: [{ name: "Vriksh Valley" }],
  creator: "Vriksh Valley",
  publisher: "Vriksh Valley",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.vrikshvalley.com",
    title: "Vriksh Valley – Where Nature Meets Nurture",
    description:
      "Elevate your home with handpicked, specially curated greenery and artisanal planters, creating a tranquil, nature-inspired haven.",
    siteName: "Vriksh Valley",
    images: [
      {
        url: "/big-logo.webp",
        width: 1200,
        height: 630,
        alt: "Vriksh Valley - Premium Plant Nursery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vriksh Valley – Where Nature Meets Nurture",
    description:
      "Elevate your home with handpicked, specially curated greenery and artisanal planters.",
    images: ["/big-logo.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add when available: google: 'your-google-verification-code',
    // Add when available: yandex: 'your-yandex-verification-code',
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.webp", sizes: "192x192", type: "image/webp" },
    ],
    apple: [{ url: "/logo.webp", sizes: "180x180", type: "image/webp" }],
    other: [
      {
        rel: "mask-icon",
        url: "/logo.webp",
      },
    ],
  },
  manifest: "/manifest.json",
};

export default async function RootLayout({ children }) {
  const offers = await loadOffers();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Vriksh Valley",
    url: "https://www.vrikshvalley.com",
    logo: "https://www.vrikshvalley.com/big-logo.webp",
    description:
      "Elevate your home with handpicked, specially curated greenery and artisanal planters, creating a tranquil, nature-inspired haven.",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-9204745612",
      contactType: "Customer Service",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi"],
    },
    sameAs: [
      "https://www.instagram.com/vrikshvalley",
      "https://www.facebook.com/vrikshvalley",
    ],
    potentialAction: {
      "@type": "SearchAction",
      target: "https://www.vrikshvalley.com/search?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  const siteNavigationData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "SiteNavigationElement",
        position: 1,
        name: "Indoor Plants",
        description:
          "Breathe life into your home – lush indoor plants to purify and uplift your space.",
        url: "https://www.vrikshvalley.com/category/indoor-plants",
      },
      {
        "@type": "SiteNavigationElement",
        position: 2,
        name: "Succulents",
        description:
          "Stunning succulents – low-maintenance green companions that bring calm and joy.",
        url: "https://www.vrikshvalley.com/category/succulents",
      },
      {
        "@type": "SiteNavigationElement",
        position: 3,
        name: "Ceramic Planters",
        description:
          "Handcrafted ceramic planters – stylish, artisanal homes for your beloved plants.",
        url: "https://www.vrikshvalley.com/category/ceramic-planters",
      },
      {
        "@type": "SiteNavigationElement",
        position: 4,
        name: "Decor",
        description:
          "Nature-inspired decor – accents to transform your space into a serene sanctuary.",
        url: "https://www.vrikshvalley.com/category/decor",
      },
      {
        "@type": "SiteNavigationElement",
        position: 5,
        name: "Contact Us",
        description: "Let's Talk Plants. Questions? Custom orders? We're here.",
        url: "https://www.vrikshvalley.com/contact-us",
      },
    ],
  };

  return (
    <html
      suppressHydrationWarning
      lang="en"
      data-scroll-behavior="smooth"
      className={`${caslonDisplay.variable} ${caslonText.variable} ${geist.variable}`}
    >
      <head suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SCREEN_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: IMAGE_SCRIPT }} />
        <meta name="apple-mobile-web-app-title" content="Vriksh Valley" />
        {/* Product photos come from Cloudinary: open the connection early */}
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link
          rel="icon"
          type="image/x-icon"
          href="/favicon.ico"
          sizes="any"
        />
        <link
          rel="apple-touch-icon"
          href="/favicon.ico"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteNavigationData),
          }}
        />
        <SkipLink />
        <script
          dangerouslySetInnerHTML={{
            __html: `
          if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
          }
        `,
          }}
        />
        <OffersSync offers={offers} at={Date.now()}>
        <Providers>
            <GlobalCartModal />
            <ToastContainer />
            <ScrollToTop />
            <PlantHelpNudge />
            <RevealObserver />
            <Analytics />
            <div className="container" id="main-content">
              {children}
            </div>
        </Providers>
        </OffersSync>
      </body>
    </html>
  );
}
