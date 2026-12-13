import test from "node:test";
import assert from "node:assert/strict";
import { buildNewProduct, buildPatch, toForm } from "../lib/admin/productForm.js";
import { cleanCategory, cleanOffers } from "../lib/admin/storeForms.js";
import { buildManualOrder, matchesSearch, statusUpdate } from "../lib/admin/orderRules.js";

const stored = {
  name: "Areca Palm",
  category: "Plants",
  Price: "₹ 450",
  price: 999,
  stock: 4,
  images: ["https://res.cloudinary.com/x/a.jpg"],
  subcategories: ["Indoor Plants"],
};

test("saving the form unchanged writes nothing, whatever shape the record is in", () => {
  const { set, remove, changes } = buildPatch(stored, toForm(stored));
  assert.deepEqual([set, remove, changes], [{}, [], []]);
});

test("a new price replaces the older price fields that would override it", () => {
  const { set, remove, changes } = buildPatch(stored, { ...toForm(stored), price: 500 });
  assert.equal(set.price, 500);
  assert.ok(remove.includes("Price"));
  assert.deepEqual(changes.map((c) => c.field), ["price"]);
  assert.equal(set.name, undefined);
});

test("stock and weight change only what they name", () => {
  const { set, remove } = buildPatch(stored, { stock: "0", weightGrams: "800" });
  assert.deepEqual(set, { stock: 0, stock_status: "out_of_stock", weightGrams: 800 });
  assert.deepEqual(remove, []);
});

test("bad values are refused", () => {
  assert.throws(() => buildPatch(stored, { price: -5 }), /Price/);
  assert.throws(() => buildPatch(stored, { stock: 1.5 }), /whole number/);
  assert.throws(() => buildPatch(stored, { images: ["https://evil.example/x.jpg"] }), /Cloudinary/);
  assert.throws(() => buildPatch(stored, { box: { l: 10, w: "", h: "" } }), /all three/);
  assert.throws(() => buildNewProduct({ name: "Pot", category: "Planters" }), /price/i);
});

test("a new product gets an address, search words and stock status", () => {
  const doc = buildNewProduct({ name: "Clay Pot & Saucer", category: "Planters", price: "199", stock: "3" });
  assert.equal(doc.slug, "clay-pot-and-saucer");
  assert.equal(doc.price, 199);
  assert.equal(doc.stock_status, "in_stock");
  assert.ok(doc.searchKeywords.includes("saucer"));
});

test("offers need sensible dates and discounts", () => {
  const offer = { title: "Seed week", discountPercent: 20, match: { category: "Seeds" }, startsAt: "2026-12-01T00:00", endsAt: "2026-12-08T23:59" };
  const [saved] = cleanOffers([offer]);
  assert.equal(saved.id, "seed-week");
  assert.equal(saved.startsAt, "2026-12-01T00:00:00+05:30");
  assert.throws(() => cleanOffers([{ ...offer, discountPercent: 95 }]), /1 to 90/);
  assert.throws(() => cleanOffers([{ ...offer, endsAt: "2026-11-01T00:00" }]), /end after/);
});

test("a subcategory with products in it cannot be removed", () => {
  const current = { name: "Plants", subcategories: [{ name: "Indoor Plants", slug: "indoor-plants", imageUrl: { desktop: "/a.webp" } }] };
  assert.throws(() => cleanCategory(current, { subcategories: [] }, ["Indoor Plants"]), /move them first/);
  const set = cleanCategory(current, { subcategories: [{ slug: "indoor-plants" }, { name: "Air Plants" }] }, ["Indoor Plants"]);
  assert.deepEqual(set.subcategories.map((s) => s.slug), ["indoor-plants", "air-plants"]);
  assert.equal(set.subcategories[0].imageUrl.desktop, "/a.webp");
});

test("orders only move forward, and delivery is dated", () => {
  assert.throws(() => statusUpdate({ status: "cancelled" }, "shipped"), /cannot/);
  assert.equal(statusUpdate({ status: "confirmed" }, "shipped", { waybill: "123" }).waybill, "123");
  assert.ok(statusUpdate({ status: "shipped" }, "delivered").delivered_date);
  assert.equal(statusUpdate({ status: "return_requested", delivered_date: "x" }, "delivered").delivered_date, undefined);
});

test("a WhatsApp order is priced from the catalogue unless a price was agreed", async () => {
  const catalogue = {
    a: { id: "a", name: "Areca", price: 450, stock: 5 },
    wall: { id: "wall", name: "Moss Wall", price: 0, priceOnCustomization: true, stock: 1 },
  };
  const getProduct = async (id) => catalogue[id] || null;
  const order = await buildManualOrder(
    { customer: { name: "Asha", phone: "98765 43210" }, items: [{ id: "a", quantity: 2 }, { id: "wall", quantity: 1, price: 3000 }], paid: true },
    getProduct,
    { orderId: "ORD-1" }
  );
  assert.equal(order.total, 3900);
  assert.equal(order.payment_status, "paid");
  assert.equal(order.status, "confirmed");
  await assert.rejects(buildManualOrder({ customer: { name: "A", phone: "123" }, items: [{ id: "a", quantity: 1 }] }, getProduct, { orderId: "x" }), /phone/);
  await assert.rejects(buildManualOrder({ customer: { name: "A", phone: "9876543210" }, items: [{ id: "a", quantity: 9 }] }, getProduct, { orderId: "x" }), /left in stock/);
});

test("order search finds by number, name, email or phone", () => {
  const order = { order_id: "ORD-20261201-AB12", customer_name: "Asha Rao", customer_email: "asha@example.com", customer_phone: "+91 98765 43210" };
  for (const q of ["ab12", "asha", "example.com", "98765 43210"]) assert.equal(matchesSearch(order, q), true, q);
  assert.equal(matchesSearch(order, "ravi"), false);
});
