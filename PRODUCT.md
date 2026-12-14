# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Home gardeners and first-time plant buyers in India (store in Ranchi, Jharkhand; shipping across India) looking for healthy plants, seeds, planters, plant care and decor. Many browse on phones. Secondary: corporate buyers (gifting, office greening) and people booking the Plant Doctor consultation.

## Product Purpose
Vriksh Valley is a plant and planter nursery's storefront. Visitors browse the catalogue by category, read care guidance, and place orders. Success: a visitor finds a plant they trust and starts an order.

## Positioning
A real nursery (Vriksh Valley Garden, Dungra, Ranchi) that grows, checks and packs its own plants, with eco packaging, care support after delivery, and a Plant Doctor service. "Where Nature Meets Nurture."

## Operating Context
- Orders are placed over WhatsApp today; Razorpay checkout and Delhivery shipping are built but hidden until the client approves online payments.
- Catalogue comes from Firestore (server-rendered listings, revalidated every 5 minutes). Categories: Plants, Seeds, Planters, Plant Care, Decor, Accessories; plus Premium Collection, New Arrivals, Offers.
- Store hours: Mon to Sat 9:00 AM to 7:00 PM, Sunday 10:00 AM to 6:00 PM.

## Capabilities and Constraints
- Next.js 16 App Router, React 19, SCSS modules with tokens in `styles/_variables.scss`, Redux cart, Firebase auth, framer-motion, Lenis, Swiper.
- Admin panel at /admin, blog, account, order tracking, plant doctor booking, offers with countdowns.
- Product photos are supplied by the client on mixed backgrounds; no studio cut-outs exist.

## Brand Commitments
- Name: Vriksh Valley (logo uses Devanagari "वृक्ष" + "VALLEY"; files `public/logo.webp`, `public/big-logo.webp`).
- Tagline: "Where Nature Meets Nurture."
- Redesign (2026-12-15): user's references are editorial nature-luxury sites (Wabi Garden, RO.MA., botany/Green matter, alethia). Chosen: light pages with a few dark moments.

## Evidence on Hand
- Impact figures shown on the site: 500 L water saved, 10 kg waste composted, 1000+ trees planted.
- Testimonials, team photos and blog posts exist in `public/testimonials`, `public/team`, `public/blog*` and Firestore.
- Do not invent ratings, customer counts, press or awards.

## Product Principles
1. Trust in the plant comes first: health, care and support are the proof.
2. Getting to an order must stay fast, especially on phones and over WhatsApp.
3. Feel like a considered nursery, not a marketplace.
