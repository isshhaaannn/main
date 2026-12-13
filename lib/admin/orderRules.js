/**
 * Rules for orders that staff record or move along by hand. Pure.
 */
import { priceCart } from "../payments/pricing.js";
import { FormError } from "./productForm.js";

/** Where an order can go next, by its current status. */
export const NEXT_STATUS = {
  confirmed: ["shipped", "delivered"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  return_requested: ["returned", "delivered"],
};

export function statusUpdate(order, to, { waybill, courier } = {}, now = new Date()) {
  if (!(NEXT_STATUS[order.status] || []).includes(to)) {
    throw new FormError(`An order that is ${order.status} cannot be marked ${to}`);
  }
  const at = now.toISOString();
  const updates = { status: to };
  if (to === "shipped") {
    if (!order.shipped_date) updates.shipped_date = at;
    const code = String(waybill || "").trim().slice(0, 40);
    if (code && !order.waybill) {
      updates.waybill = code;
      updates.awb_code = code;
      updates.courier_name = String(courier || "").trim().slice(0, 40) || "Delhivery";
    }
  }
  // The delivery date starts the 48 hours for reporting damage; a rejected report keeps the first one.
  if (to === "delivered" && !order.delivered_date) updates.delivered_date = at;
  return updates;
}

const line = (v, max) => String(v ?? "").trim().slice(0, max);

/**
 * An order taken on WhatsApp or by phone, priced from the catalogue exactly as
 * the site prices it. A line may carry its own `price` (for price-on-request
 * items or an agreed price).
 */
export async function buildManualOrder(input, getProduct, { orderId, now = new Date() }) {
  const customer = input?.customer || {};
  const name = line(customer.name, 80);
  const phone = line(customer.phone, 20).replace(/[^\d+]/g, "");
  if (!name) throw new FormError("Enter the customer's name");
  if (phone.replace(/\D/g, "").length < 10) throw new FormError("Enter a 10 digit phone number");

  const items = Array.isArray(input.items) ? input.items : [];
  if (!items.length) throw new FormError("Add at least one product");

  const agreed = new Map();
  for (const it of items) {
    if (it.price === "" || it.price === null || it.price === undefined) continue;
    const price = Number(it.price);
    if (!Number.isFinite(price) || price <= 0) throw new FormError("An agreed price must be more than zero");
    agreed.set(String(it.id), { price, variant: it.variant || null });
  }
  const productFor = async (id) => {
    const product = await getProduct(id);
    const own = agreed.get(id);
    if (!product || !own) return product;
    return { ...product, price: own.price, priceOnCustomization: false, variants: own.variant ? [{ label: own.variant, price: own.price }] : null };
  };

  const priced = await priceCart(items.map(({ id, quantity, variant, size, color }) => ({ id, quantity, variant, size, color })), productFor, { now });

  const a = input.address || {};
  const address = {
    name,
    phone,
    line1: line(a.line1, 120),
    line2: line(a.line2, 120),
    city: line(a.city, 60),
    state: line(a.state, 60),
    pincode: line(a.pincode, 6),
  };
  const status = input.delivered ? "delivered" : "confirmed";
  const paid = input.paid === true;
  const at = now.toISOString();

  return {
    order_id: orderId,
    kind: "cart",
    source: "whatsapp",
    status,
    payment_status: paid ? "paid" : "unpaid",
    payment_method: "WhatsApp",
    ...(paid ? { payment_date: at } : {}),
    order_date: at,
    ...(status === "delivered" ? { delivered_date: at } : {}),
    customer_name: name,
    customer_phone: phone,
    customer_email: line(customer.email, 120).toLowerCase() || null,
    user_id: null,
    shipping_address: address.line1 || address.pincode ? address : null,
    items: priced.lines.map((l) => ({
      product_id: l.productId,
      name: l.name,
      image: l.image,
      variant: l.variant,
      size: l.size,
      color: l.color,
      quantity: l.quantity,
      price: l.unitPaise / 100,
      regular_price: l.regularPaise / 100,
      price_paise: l.unitPaise,
      line_total_paise: l.lineTotalPaise,
      offer_id: l.offerId,
      weight_grams: l.weightGrams,
    })),
    subtotal: priced.subtotalPaise / 100,
    total: priced.totalPaise / 100,
    total_paise: priced.totalPaise,
    shipping_charges: 0,
    currency: priced.currency,
    shipment_status: null,
    free_shipping: true,
    // no automatic emails for orders the team is already talking to
    email_sent: true,
    owner_alerted: true,
  };
}

/** Whether an order matches what staff typed in the search box. */
export function matchesSearch(order, needle) {
  const q = String(needle || "").trim().toLowerCase();
  if (!q) return true;
  const digits = q.replace(/\D/g, "");
  const hay = [order.order_id, order.customer_name, order.customer_email, order.waybill].filter(Boolean).join("\n").toLowerCase();
  if (hay.includes(q)) return true;
  return digits.length >= 4 && /^[\d\s+-]+$/.test(q) && String(order.customer_phone || "").replace(/\D/g, "").includes(digits);
}
