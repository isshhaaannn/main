import test from "node:test";
import assert from "node:assert/strict";
import { readNeed } from "../lib/needs.js";
import { estimateDelivery, deliveryDates, isPincode, zoneOf } from "../lib/delivery.js";
import { checkOrderAddress, orderMessage, whatsappLink } from "../lib/whatsappOrder.js";

const plant = (o) => ({ category: "Plants", subcategories: [], ...o });

test("needs are read from everyday words, and the rest of the search is kept", () => {
  assert.equal(readNeed("pet friendly").need.id, "pets");
  assert.deepEqual([readNeed("pet safe succulents").need.id, readNeed("pet safe succulents").rest], ["pets", "succulents"]);
  assert.equal(readNeed("Low-Light plants").need.id, "low-light");
  assert.equal(readNeed("plants for balcony").rest, "");
  assert.equal(readNeed("housewarming gift").need.id, "gifts");
  assert.equal(readNeed("snake plant"), null);
  assert.equal(readNeed("petunia"), null);
  assert.equal(readNeed("catmint"), null);
});

test("a plant marked NOT pet-friendly is never offered for pets", () => {
  const { need } = readNeed("pets");
  assert.equal(need.test(plant({ petFriendly: "Pet-Friendly" })), true);
  assert.equal(need.test(plant({ petFriendly: "NOT Pet-Friendly" })), false);
  assert.equal(need.test(plant({})), false);
});

test("delivery estimate follows the shipping policy and skips weekends", () => {
  assert.deepEqual(["110001", "834001", "831001", "744101", "797001"].map(zoneOf), ["metro", "capital", "city", "remote", "remote"]);
  // ordered Thursday 17 Dec 2026: packed Friday, then 3 to 4 business days
  assert.equal(deliveryDates(estimateDelivery("110001", new Date(2026, 11, 17))), "Wed 23 Dec to Thu 24 Dec");
  assert.equal(estimateDelivery("12345"), null);
  assert.equal(isPincode("012345"), false);
});

test("the WhatsApp order carries items, total and address", () => {
  const order = { items: [{ name: "Snake Plant", options: ["6inch pot"], qty: 2, price: 299 }], savings: 0 };
  const { value } = checkOrderAddress({ name: " Asha  Rao ", pincode: "834 001", city: "Ranchi", line: "12 Main Road", landmark: "" });
  const text = orderMessage(order, value);
  for (const part of ["Snake Plant (6inch pot) × 2 = ₹598", "Total: ₹598", "Asha Rao", "12 Main Road", "Ranchi 834001"]) assert.ok(text.includes(part), part);
  assert.ok(!text.includes("Near"));
  assert.ok(whatsappLink(text).startsWith("https://wa.me/919204745612?text="));
});

test("the order form says what is missing", () => {
  assert.deepEqual(Object.keys(checkOrderAddress({ name: "A" }).errors).sort(), ["city", "line", "name", "pincode"]);
});
