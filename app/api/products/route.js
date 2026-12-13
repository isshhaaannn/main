import { NextResponse } from "next/server";
import { getCards, searchCards } from "@/lib/server/catalogue";
import { readProductById } from "@/lib/server/productStore";
import { rateLimited } from "@/lib/server/http";

/**
 * GET /api/products            all product cards
 * GET /api/products?category=  one category (by its name, as products store it)
 * GET /api/products?featured=1 the featured ones
 * GET /api/products?q=         search
 * GET /api/products?id=        one product, read fresh (cart and quick view)
 *
 * Public catalogue data. Vercel's CDN keeps each list for one minute, so an
 * admin edit shows quickly.
 */
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const category = params.get("category");
  const q = (params.get("q") || "").slice(0, 80).trim();

  try {
    const id = params.get("id");
    if (id) {
      const limited = rateLimited(request, "product", { limit: 120 });
      if (limited) return limited;
      // ids are often the product's name ("1.5L Pressure Sprayer"); only a slash cannot be one
      const valid = id.length <= 200 && !id.includes("/") && id !== "." && id !== "..";
      const product = valid ? await readProductById(id) : null;
      return NextResponse.json(product ? { product } : { error: "Product not found" }, {
        status: product ? 200 : 404,
        headers: { "Cache-Control": "no-store" },
      });
    }
    let products = q.length >= 2 ? await searchCards(q) : await getCards();
    if (category) products = products.filter((p) => p.category === category);
    if (params.get("featured")) products = products.filter((p) => p.featured === true);
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("catalogue error:", error.message);
    return NextResponse.json(
      { error: "Products are unavailable right now" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
