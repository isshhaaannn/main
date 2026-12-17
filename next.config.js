// Google Analytics may load only once it has an ID (lib/track.js)
const GA = (hosts) => (process.env.NEXT_PUBLIC_GA_ID ? hosts : "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  compiler: {
    // Drop console.log/debug noise from production bundles; keep errors and warnings.
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  poweredByHeader: false,
  async redirects() {
    // the old /products/category/… listings now live under /category/…
    const subcategories = {
      decor: "garden-decor kokedama moss-walls terrarium-biocrew terrariums",
      "plant-care": "garden-tools pest-control plant-stands potting-mix-and-organic-fertilizers watering-tools",
      planters: "ceramic eco-friendly growbags-and-seedling-tray plastic recycled terracota",
      plants:
        "air-plants aquatic-plants bonsai cactus creepers-and-climbers flowering-plants foliage-plants fruiting-plants hanging-plants indoor-plants medicinal-plants outdoor-plants succulents terrarium-plants winter-plants",
      seeds: "bulbs flowering-seeds fruiting-seeds microgreens-and-herbs vegetable-seeds",
    };
    const oldListings = Object.entries(subcategories).flatMap(([category, list]) =>
      list.split(" ").map((sub) => ({
        source: `/products/category/${sub}`,
        destination: `/category/${category}/${sub}`,
        permanent: true,
      })),
    );

    return [
      ...oldListings,
      { source: "/products/category/:slug", destination: "/products", permanent: false },
      {
        source: "/auth",
        destination: "/auth/signin",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "/blogs",
        permanent: true,
      },
      {
        source: "/blog/:slug",
        destination: "/blogs/:slug",
        permanent: true,
      },
    ];
  },
  async headers() {
    // Static files in /public: cache in the browser for 30 days and refresh in
    // the background for up to a year, so repeat visits and page changes load
    // images, icons and fonts from cache instead of the network.
    // (Hashed /_next/static files are cached as immutable by Next.js itself.)
    const staticAssetCache = {
      key: "Cache-Control",
      value: "public, max-age=2592000, stale-while-revalidate=31536000",
    };

    return [
      {
        source: "/:all*(png|jpg|jpeg|webp|avif|gif|svg|ico|woff|woff2|ttf|otf|mp4)",
        headers: [staticAssetCache],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // eval is only needed by the development server
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://apis.google.com${GA(" https://*.googletagmanager.com")}`,
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              `img-src 'self' data: blob: https://res.cloudinary.com https://*.googleusercontent.com https://*.cdninstagram.com https://vrikshvalley.com${GA(" https://*.google-analytics.com https://*.googletagmanager.com")}`,
              "font-src 'self' data: https://fonts.gstatic.com",
              // blob: lets three.js unpack the textures inside the 3D models (public/3d)
              `connect-src 'self' blob: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://api.razorpay.com https://lumberjack.razorpay.com https://res.cloudinary.com https://api.cloudinary.com${GA(" https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com")}`,
              "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.firebaseapp.com https://accounts.google.com https://www.instagram.com https://www.google.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
    // Vercel does no resizing (its quota ran out, which left broken pictures).
    // lib/imageLoader.js picks a Cloudinary size or a copy made in advance.
    loader: "custom",
    loaderFile: "./lib/imageLoader.js",
    deviceSizes: [360, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ["image/webp"],
    minimumCacheTTL: 31536000,
    qualities: [60, 70, 75, 85],
  },
};

module.exports = nextConfig;
