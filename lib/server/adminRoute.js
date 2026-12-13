import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/serverAuth";
import { isAdminConfigured } from "./firebaseAdmin";
import { handleRouteError, jsonError, rateLimited } from "./http";
import { FormError } from "@/lib/admin/productForm";
import { PricingError } from "@/lib/payments/pricing";

/**
 * Wraps an admin API handler: staff only, service account required, errors
 * turned into messages the panel can show.
 * handler({ request, params, body, actor }) returns a plain object.
 */
export function adminRoute(label, handler) {
  return async (request, context) => {
    const limited = rateLimited(request, `admin-${label}`, { limit: 120 });
    if (limited) return limited;
    const auth = await requireAdmin(request);
    if (auth.response) return auth.response;
    if (!isAdminConfigured()) {
      return jsonError("The server has no Firebase service account. Set FIREBASE_SERVICE_ACCOUNT_BASE64 on the host.", 503, "NOT_CONFIGURED");
    }
    try {
      const params = context?.params ? await context.params : {};
      const body = request.method === "GET" ? {} : (await request.json().catch(() => ({}))) || {};
      const result = await handler({ request, params, body, actor: auth.user.email || auth.user.uid });
      return NextResponse.json(result ?? { success: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof FormError || error instanceof PricingError) return jsonError(error.message, 400, error.code);
      return handleRouteError(error, `admin-${label}`);
    }
  };
}
