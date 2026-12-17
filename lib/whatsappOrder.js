/** The order message a customer sends on WhatsApp. One writer for the product page, drawer and cart. */
export const ORDER_WHATSAPP_NUMBER = "919204745612";

const money = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
const clean = (v, max = 160) => String(v || "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * order:   { items: [{ name, options, qty, price, link }], savings, quote }
 * address: { name, pincode, city, line, landmark } or null
 */
export function orderMessage(order, address = null, dates = "") {
  const total = order.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const lines = [order.quote ? "Hi, I'd like a quote for:" : "Hi, I'd like to order:", ""];
  for (const i of order.items) {
    const options = (i.options || []).filter(Boolean).join(", ");
    lines.push(`• ${i.name}${options ? ` (${options})` : ""} × ${i.qty}${order.quote ? "" : ` = ${money(i.price * i.qty)}`}`);
    if (i.link) lines.push(`  ${i.link}`);
  }
  if (!order.quote) {
    lines.push("", "Delivery: FREE", `Total: ${money(total)}`);
    if (order.savings > 0) lines.push(`(Offer savings: ${money(order.savings)})`);
  }
  if (address) {
    lines.push("", "Deliver to:", clean(address.name, 80), clean(address.line));
    if (clean(address.landmark)) lines.push(`Near ${clean(address.landmark, 80)}`);
    lines.push(`${clean(address.city, 60)} ${address.pincode}`);
    if (dates) lines.push(`Estimated delivery shown: ${dates}`);
  }
  return lines.join("\n");
}

export const whatsappLink = (text) => `https://wa.me/${ORDER_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

/** { value } or { errors } for the short order form. */
export function checkOrderAddress(input = {}) {
  const value = {
    name: clean(input.name, 80),
    pincode: String(input.pincode || "").replace(/\D/g, "").slice(0, 6),
    city: clean(input.city, 60),
    line: clean(input.line),
    landmark: clean(input.landmark, 80),
  };
  const errors = {};
  if (value.name.length < 2) errors.name = "Enter your name";
  if (!/^[1-9]\d{5}$/.test(value.pincode)) errors.pincode = "Enter your 6-digit pincode";
  if (value.city.length < 2) errors.city = "Enter your city or town";
  if (value.line.length < 5) errors.line = "Enter your house number and street";
  return Object.keys(errors).length ? { errors } : { value };
}
