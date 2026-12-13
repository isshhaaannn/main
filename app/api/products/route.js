import { NextResponse } from "next/server";
import { getCards, searchCards } from "@/lib/server/catalogue";

/**
 * GET /api/products            all product cards
 * GET /api/products?category=  one category (by its name, as products store it)
 * GET /api/products?featured=1 the featured ones
 * GET /api/products?q=         search
 *
 * Public catalogue data. Vercel's CDN keeps each answer for five minutes.
 */
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const category = params.get("category");
  const q = (params.get("q") || "").slice(0, 80).trim();

  try {
    let products = q.length >= 2 ? await searchCards(q) : await getCards();
    if (category) products = products.filter((p) => p.category === category);
    if (params.get("featured")) products = products.filter((p) => p.featured === true);
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch (error) {
    console.error("catalogue error:", error.message);
    return NextResponse.json(
      { error: "Products are unavailable right now" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
