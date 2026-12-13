import { adminRoute } from "@/lib/server/adminRoute";
import { getOrderForAdmin, runAdminAction } from "@/lib/server/adminOrders";
import { CheckoutError } from "@/lib/server/orders";

export const dynamic = "force-dynamic";

export const GET = adminRoute("order", async ({ params }) => {
  const order = await getOrderForAdmin(params.orderId);
  if (!order) throw new CheckoutError("Order not found", 404);
  return { order };
});

/**
 * POST { action, note, to, waybill, courier }  actions: set_status, mark_paid, mark_refunded,
 * retry_shipment, resend_email, cancel_refund, resolve_attention, add_note
 */
export const POST = adminRoute("order-action", async ({ params, body, actor }) => {
  const { action, note, to, waybill, courier } = body;
  return { success: true, ...(await runAdminAction(params.orderId, String(action || ""), { note, to, waybill, courier }, actor)) };
});
