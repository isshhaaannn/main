import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/server/firebaseAdmin";
import { ORDERS, CheckoutError, fulfilOrder, cancelOrderForCustomer, newOrderId } from "@/lib/server/orders";
import { writeLog } from "./adminLog";
import { refreshStore } from "./adminCatalogue";
import { loadOffers } from "./offersStore";
import { buildManualOrder, matchesSearch, statusUpdate } from "@/lib/admin/orderRules";
import { normalizeProductRecord, stockOf } from "@/lib/productPricing";

export const FILTERS = ["all", "attention", "paid", "shipment_failed", "service", "returns"];

const matches = {
  all: () => true,
  attention: (o) => o.needs_attention === true,
  paid: (o) => o.payment_status === "paid",
  shipment_failed: (o) => o.shipment_status === "failed",
  service: (o) => o.kind === "service",
  returns: (o) => o.status === "return_requested",
};

const PAGE = 200;
const SEARCH_LIMIT = 5000;

const summary = (id, o) => ({
  order_id: o.order_id || id,
  order_date: o.order_date,
  kind: o.kind,
  source: o.source || null,
  status: o.status,
  payment_status: o.payment_status,
  shipment_status: o.shipment_status || null,
  total: o.total,
  customer_name: o.customer_name || null,
  customer_email: o.customer_email || null,
  needs_attention: Boolean(o.needs_attention),
  appointment: o.appointment || null,
  item_count: (o.items || []).reduce((n, i) => n + (i.quantity || 0), 0),
});

/** Goes back through every order for an id, name, email, phone or waybill. */
async function searchOrders(q) {
  const orders = adminDb().collection(ORDERS);
  const rows = [];
  let after = null;
  for (let seen = 0; seen < SEARCH_LIMIT && rows.length < PAGE; ) {
    let query = orders.orderBy("order_date", "desc");
    if (after) query = query.startAfter(after);
    const snap = await query.limit(500).get();
    if (!snap.size) break;
    seen += snap.size;
    snap.forEach((d) => {
      if (matchesSearch({ order_id: d.id, ...d.data() }, q)) rows.push(summary(d.id, d.data()));
    });
    after = snap.docs[snap.size - 1].data().order_date;
    if (snap.size < 500) break;
  }
  return { rows: rows.slice(0, PAGE), counts: {}, next: null };
}

/**
 * Orders, newest first, a page at a time (`before` is the last page's cursor).
 * Filtered in memory so no extra Firestore index is needed.
 */
export async function listOrdersAdmin(filter = "all", { q = "", before = null } = {}) {
  if (q.trim()) return searchOrders(q);
  let query = adminDb().collection(ORDERS).orderBy("order_date", "desc");
  if (before) query = query.startAfter(before);
  const snap = await query.limit(PAGE).get();
  const test = matches[filter] || matches.all;
  const rows = [];
  const counts = { attention: 0, shipment_failed: 0, returns: 0 };
  snap.forEach((d) => {
    const o = d.data();
    if (o.needs_attention) counts.attention++;
    if (o.shipment_status === "failed") counts.shipment_failed++;
    if (o.status === "return_requested") counts.returns++;
    if (test(o)) rows.push(summary(d.id, o));
  });
  return { rows, counts, next: snap.size === PAGE ? snap.docs[snap.size - 1].data().order_date : null };
}

/** Records an order taken on WhatsApp or by phone and takes its stock. */
export async function createManualOrder(input, actor) {
  await loadOffers();
  const db = adminDb();
  const orderId = newOrderId();
  const getProduct = async (id) => {
    const snap = await db.collection("products").doc(String(id)).get();
    return snap.exists ? normalizeProductRecord({ id: snap.id, ...snap.data() }) : null;
  };
  const order = await buildManualOrder(input, getProduct, { orderId });

  const demand = new Map();
  for (const it of order.items) demand.set(it.product_id, (demand.get(it.product_id) || 0) + it.quantity);
  const ids = [...demand.keys()];

  await db.runTransaction(async (tx) => {
    const refs = ids.map((id) => db.collection("products").doc(id));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    const deducted = {};
    snaps.forEach((snap, i) => {
      const stock = snap.exists ? stockOf(snap.data()) : 0;
      const wanted = demand.get(ids[i]);
      if (!Number.isFinite(stock)) return;
      if (stock < wanted) {
        throw new CheckoutError(`Only ${stock} of ${snap.data()?.name || "a product"} in stock. Update the stock first.`, 409, "OUT_OF_STOCK");
      }
      deducted[ids[i]] = wanted;
      tx.update(refs[i], { stock: stock - wanted, stock_status: stock > wanted ? "in_stock" : "out_of_stock" });
    });
    tx.set(db.collection(ORDERS).doc(orderId), {
      ...order,
      stock_adjusted: true,
      stock_deducted_map: deducted,
      updated_at: FieldValue.serverTimestamp(),
      events: [{ at: new Date().toISOString(), type: "recorded_by_staff", by: actor, note: String(input.note || "").trim().slice(0, 500) || null }],
    });
    writeLog({ by: actor, action: "order added", target: orderId }, tx);
  });
  refreshStore();
  return { order_id: orderId };
}

const clean = (v) => JSON.parse(JSON.stringify(v ?? null, (k, x) => (x && typeof x.toDate === "function" ? x.toDate().toISOString() : x)));

export async function getOrderForAdmin(orderId) {
  const snap = await adminDb().collection(ORDERS).doc(orderId).get();
  return snap.exists ? clean(snap.data()) : null;
}

/** Staff actions. Every one is logged on the order's event timeline. */
export async function runAdminAction(orderId, action, input = {}, actor = "staff") {
  const result = await applyAction(orderId, action, input, actor);
  await writeLog({ by: actor, action: `order ${action.replace(/_/g, " ")}`, target: orderId, changes: input.to ? [{ field: "status", from: "", to: input.to }] : [] })
    .catch((error) => console.error("admin log:", error.message));
  // cancelling puts stock back on the shelf
  if (action === "cancel_refund") refreshStore();
  return result;
}

async function applyAction(orderId, action, { note, to, waybill, courier }, actor) {
  const ref = adminDb().collection(ORDERS).doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) throw new CheckoutError("Order not found", 404);
  const order = snap.data();
  const log = (type, extra = {}) => ({ at: new Date().toISOString(), type, by: actor, ...extra });

  switch (action) {
    case "retry_shipment": {
      if (order.payment_status !== "paid") throw new CheckoutError("Order is not paid", 409);
      if (order.kind === "cart" && !order.shipping_address?.pincode) throw new CheckoutError("This order has no delivery address", 409);
      await ref.update({ events: FieldValue.arrayUnion(log("admin_retry_shipment")) });
      const r = await fulfilOrder(orderId);
      return { message: r.busy ? "Fulfilment is already running, try again in a minute." : "Shipment retried." };
    }
    case "resend_email": {
      if (order.payment_status !== "paid") throw new CheckoutError("Order is not paid", 409);
      await ref.update({ email_sent: false, events: FieldValue.arrayUnion(log("admin_resend_email")) });
      await fulfilOrder(orderId);
      return { message: "Confirmation email re-sent." };
    }
    case "cancel_refund": {
      await cancelOrderForCustomer({ orderId, uid: order.user_id || actor, reason: note || "Cancelled by store", byAdmin: true });
      // money taken outside Razorpay has to be returned by hand
      const byHand = order.payment_status === "paid" && !order.razorpay_payment_id;
      await ref.update({ ...(byHand ? { payment_status: "refund_needed" } : {}), events: FieldValue.arrayUnion(log("admin_cancelled")) });
      return { message: byHand ? "Order cancelled. Send the refund yourself, then mark it refunded." : "Order cancelled and refund started." };
    }
    case "resolve_attention": {
      await ref.update({ needs_attention: false, updated_at: FieldValue.serverTimestamp(), events: FieldValue.arrayUnion(log("attention_resolved", { note: note || null })) });
      return { message: "Marked as handled." };
    }
    case "set_status": {
      const updates = statusUpdate(order, to, { waybill, courier });
      await ref.update({ ...updates, updated_at: FieldValue.serverTimestamp(), events: FieldValue.arrayUnion(log(`marked_${to}`, { note: note || null })) });
      return { message: `Marked ${to.replace(/_/g, " ")}.` };
    }
    case "mark_paid": {
      if (order.payment_status !== "unpaid") throw new CheckoutError("Only an unpaid order can be marked paid", 409);
      await ref.update({ payment_status: "paid", payment_date: new Date().toISOString(), updated_at: FieldValue.serverTimestamp(), events: FieldValue.arrayUnion(log("marked_paid", { note: note || null })) });
      return { message: "Marked paid." };
    }
    case "mark_refunded": {
      const owed = ["refund_needed", "refund_pending"].includes(order.payment_status) || (order.payment_status === "paid" && ["returned", "cancelled"].includes(order.status));
      if (!owed) throw new CheckoutError("No refund is due on this order", 409);
      await ref.update({ payment_status: "refunded", updated_at: FieldValue.serverTimestamp(), events: FieldValue.arrayUnion(log("marked_refunded", { note: note || null })) });
      return { message: "Marked refunded." };
    }
    case "add_note": {
      const text = String(note || "").trim().slice(0, 500);
      if (!text) throw new CheckoutError("Write a note first", 400);
      await ref.update({ events: FieldValue.arrayUnion(log("note", { note: text })) });
      return { message: "Note added." };
    }
    default:
      throw new CheckoutError("Unknown action", 400);
  }
}
