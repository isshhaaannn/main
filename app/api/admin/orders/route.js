import { adminRoute } from "@/lib/server/adminRoute";
import { createManualOrder, listOrdersAdmin } from "@/lib/server/adminOrders";

export const dynamic = "force-dynamic";

/** GET ?filter=attention&q=&before=  (store staff only) */
export const GET = adminRoute("orders", ({ request }) => {
  const params = new URL(request.url).searchParams;
  return listOrdersAdmin(params.get("filter") || "all", { q: (params.get("q") || "").slice(0, 80), before: params.get("before") });
});

/** Records a WhatsApp or phone order. */
export const POST = adminRoute("order-add", ({ body, actor }) => createManualOrder(body, actor));
