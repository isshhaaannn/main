import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/serverAuth";
import { adminDb, isAdminConfigured } from "@/lib/server/firebaseAdmin";
import { jsonError, rateLimited } from "@/lib/server/http";

/** GET /api/account/export: the signed-in customer's profile, saved cart and orders. */
export async function GET(request) {
  const limited = rateLimited(request, "account-export", { limit: 5 });
  if (limited) return limited;
  const auth = await requireAuth(request, { checkRevoked: true });
  if (auth.response) return auth.response;
  if (!isAdminConfigured()) return jsonError("Downloading your data is not available online yet.", 503);

  const { uid, email } = auth.user;
  try {
    const db = adminDb();
    const [profile, cart, orders] = await Promise.all([
      db.collection("profiles").doc(uid).get(),
      db.collection("carts").doc(uid).get(),
      db.collection("orders").where("user_id", "==", uid).get(),
    ]);
    return NextResponse.json(
      {
        exported_at: new Date().toISOString(),
        sign_in: { email: email || null },
        profile: profile.data() || null,
        cart: cart.data() || null,
        orders: orders.docs.map((d) => ({ id: d.id, ...d.data() })),
      },
      {
        headers: {
          "Cache-Control": "no-store",
          "Content-Disposition": 'attachment; filename="my-vriksh-valley-data.json"',
        },
      }
    );
  } catch (error) {
    console.error("account export failed:", error.message);
    return jsonError("Could not collect your data. Please try again.", 502);
  }
}
