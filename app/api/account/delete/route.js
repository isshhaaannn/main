import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/serverAuth";
import { adminAuth, adminDb, isAdminConfigured } from "@/lib/server/firebaseAdmin";
import { jsonError, rateLimited } from "@/lib/server/http";

/**
 * POST /api/account/delete
 * Removes the signed-in customer's profile (addresses and wishlist live in it),
 * saved cart and sign-in. Order records are kept: they are the shop's sales and
 * tax records.
 */
export async function POST(request) {
  const limited = rateLimited(request, "account-delete", { limit: 5 });
  if (limited) return limited;
  const auth = await requireAuth(request, { checkRevoked: true });
  if (auth.response) return auth.response;
  // Without admin access the sign-in cannot be removed, so say so instead of half deleting.
  if (!isAdminConfigured()) return jsonError("Account deletion is not available online yet.", 503);

  const { uid } = auth.user;
  try {
    await Promise.all(["profiles", "carts"].map((name) => adminDb().collection(name).doc(uid).delete()));
    // last, so that a failure above leaves a customer who can sign in and retry
    await adminAuth().deleteUser(uid);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("account delete failed:", error.message);
    return jsonError("Could not delete the account. Please try again.", 502);
  }
}
