/**
 * Turns a stored product into the admin form and back. Pure, so it is tested
 * without a database.
 *
 * Catalogue records keep prices and other fields in several shapes, so a save
 * writes ONLY what the person changed: the form is built from the stored record,
 * and a field equal to what was shown is never rewritten.
 */
import { normalizeProductRecord } from "../productPricing.js";

export const CATEGORIES = ["Plants", "Planters", "Seeds", "Plant Care", "Decor", "Accessories"];

const TEXT_FIELDS = ["name", "knowAboutProduct", "description", "additionalDetails", "whatsInTheBox", "color", "petFriendly", "maintenanceLevel", "light"];
const LIST_FIELDS = ["subcategories", "sizes", "colors", "images", "searchKeywords"];
const FLAG_FIELDS = ["featured", "new_arrivals"];
const BOX_SIDES = ["l", "w", "h"];

export class FormError extends Error {}

const str = (v) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const imageUrl = (img) => (typeof img === "string" ? img : img?.url || img?.src || "");

export const slugify = (name) =>
  String(name || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export function toForm(record = {}) {
  const p = normalizeProductRecord(record);
  const form = {
    category: str(record.category),
    priceOnRequest: record.priceOnCustomization === true || p.priceOnCustomization,
    price: p.price > 0 ? p.price : "",
    variants: (p.variants?.length || 0) > 1 ? p.variants.map((v) => ({ label: v.label, price: v.price })) : [],
    stock: Number.isFinite(p.stock) ? p.stock : 0,
    weightGrams: Number(record.weightGrams) > 0 ? Number(record.weightGrams) : "",
    box: Object.fromEntries(BOX_SIDES.map((s) => [s, Number(record.box_cm?.[s]) > 0 ? Number(record.box_cm[s]) : ""])),
  };
  for (const key of TEXT_FIELDS) form[key] = str(record[key]);
  for (const key of FLAG_FIELDS) form[key] = record[key] === true;
  for (const key of LIST_FIELDS) {
    const list = Array.isArray(record[key]) ? record[key] : [];
    form[key] = (key === "images" ? p.images.map(imageUrl) : list.map(str)).filter((s) => s && s !== "-");
  }
  return form;
}

function number(value, label, { min = 0, max = 1_000_000, whole = false } = {}) {
  if (value === "" || value === null || value === undefined) return "";
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (whole && !Number.isInteger(n))) {
    throw new FormError(`${label} must be ${whole ? "a whole number" : "a number"} from ${min} to ${max}`);
  }
  return n;
}

/** Cleans what the browser sent; only fields present in `input` are returned. */
export function cleanInput(input = {}) {
  const out = {};
  const has = (k) => Object.prototype.hasOwnProperty.call(input, k);
  for (const key of TEXT_FIELDS) {
    if (!has(key)) continue;
    out[key] = String(input[key] ?? "").trim().slice(0, key === "name" ? 150 : 6000);
  }
  for (const key of LIST_FIELDS) {
    if (!has(key)) continue;
    if (!Array.isArray(input[key])) throw new FormError(`${key} must be a list`);
    out[key] = input[key].map((s) => String(s ?? "").trim().slice(0, 500)).filter(Boolean).slice(0, 40);
  }
  if (out.images?.some((u) => !/^(https:\/\/res\.cloudinary\.com\/|\/(?!\/))/.test(u))) {
    throw new FormError("Pictures must be Cloudinary links (https://res.cloudinary.com/…) or files on this site");
  }
  for (const key of FLAG_FIELDS) if (has(key)) out[key] = input[key] === true;
  if (has("name") && !out.name) throw new FormError("Give the product a name");
  if (has("category")) {
    out.category = String(input.category || "");
    if (!CATEGORIES.includes(out.category)) throw new FormError("Pick a category from the list");
  }
  if (has("priceOnRequest")) out.priceOnRequest = input.priceOnRequest === true;
  if (has("price")) out.price = number(input.price, "Price", { min: 1 });
  if (has("variants")) {
    if (!Array.isArray(input.variants)) throw new FormError("variants must be a list");
    out.variants = input.variants.slice(0, 20).map((v) => {
      const label = String(v?.label ?? "").trim().slice(0, 80);
      const price = number(v?.price, `Price of ${label || "an option"}`, { min: 1 });
      if (!label || price === "") throw new FormError("Every option needs a name and a price");
      return { label, price };
    });
    if (new Set(out.variants.map((v) => v.label)).size !== out.variants.length) throw new FormError("Two options have the same name");
  }
  if (has("stock")) out.stock = number(input.stock, "Stock", { whole: true, max: 100_000 }) || 0;
  if (has("weightGrams")) out.weightGrams = number(input.weightGrams, "Weight (grams)", { min: 1, max: 100_000, whole: true });
  if (has("box")) out.box = Object.fromEntries(BOX_SIDES.map((s) => [s, number(input.box?.[s], "Box size (cm)", { min: 1, max: 300 })]));
  return out;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What saving `input` over `record` changes.
 * @returns {{ set: object, remove: string[], changes: {field, from, to}[] }}
 */
export function buildPatch(record, input) {
  const before = toForm(record);
  const next = cleanInput(input);
  const set = {};
  const remove = [];
  const changes = [];
  const changed = (key) => key in next && !same(next[key], before[key]);
  const note = (field, to = next[field]) => changes.push({ field, from: before[field], to });

  for (const key of [...TEXT_FIELDS, ...LIST_FIELDS, ...FLAG_FIELDS, "category"]) {
    if (!changed(key)) continue;
    set[key] = next[key];
    note(key);
  }

  if (changed("stock")) {
    set.stock = next.stock;
    set.stock_status = next.stock > 0 ? "in_stock" : "out_of_stock";
    note("stock");
  }
  if (changed("weightGrams")) {
    if (next.weightGrams === "") remove.push("weightGrams");
    else set.weightGrams = next.weightGrams;
    note("weightGrams");
  }
  if (changed("box")) {
    const sides = Object.values(next.box);
    if (sides.every((v) => v === "")) remove.push("box_cm");
    else if (sides.some((v) => v === "")) throw new FormError("Fill in all three box sides, or none");
    else set.box_cm = next.box;
    note("box");
  }

  if (changed("price") || changed("variants") || changed("priceOnRequest")) {
    const onRequest = next.priceOnRequest ?? before.priceOnRequest;
    const variants = next.variants ?? before.variants;
    const price = variants.length ? variants[0].price : next.price ?? before.price;
    if (!onRequest && price === "") throw new FormError("Enter a price, or tick price on request");

    // Older price fields would override the new price, so they go.
    for (const key of Object.keys(record)) {
      if (key === "Price" || key === "priceValue" || /alternate/i.test(key)) remove.push(key);
    }
    set.priceOnCustomization = onRequest;
    set.price = price === "" ? 0 : price;
    if (variants.length > 1) set.variants = variants.map((v, i) => ({ id: `v${i}`, name: v.label, label: v.label, price: v.price }));
    else if ("variants" in record) remove.push("variants");
    for (const field of ["price", "variants", "priceOnRequest"]) if (changed(field)) note(field);
  }

  return { set, remove, changes };
}

/** The document for a new product. */
export function buildNewProduct(input, now = new Date()) {
  const required = { name: "", category: "", price: "", priceOnRequest: false, variants: [], stock: 0, images: [], ...input };
  const { set } = buildPatch({ priceOnCustomization: false }, required);
  if (!set.name) throw new FormError("Give the product a name");
  if (!set.category) throw new FormError("Pick a category from the list");
  if (!set.priceOnCustomization && !(set.price > 0)) throw new FormError("Enter a price, or tick price on request");
  const slug = slugify(set.name);
  if (!slug) throw new FormError("The name needs some letters or numbers");
  const stock = set.stock || 0;
  return {
    rating: 0,
    featured: false,
    new_arrivals: true,
    subcategories: [],
    images: [],
    ...set,
    stock,
    stock_status: stock > 0 ? "in_stock" : "out_of_stock",
    slug,
    searchKeywords: set.searchKeywords?.length
      ? set.searchKeywords
      : [...new Set(`${set.name} ${set.category}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2))],
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  };
}
