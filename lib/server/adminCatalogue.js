/** Products, categories and offers as the admin panel reads and saves them. */
import { revalidatePath, revalidateTag } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./firebaseAdmin";
import { CheckoutError } from "./orders";
import { writeLog } from "./adminLog";
import { OFFERS } from "@/lib/offers";
import { buildNewProduct, buildPatch, toForm } from "@/lib/admin/productForm";
import { cleanCategory, cleanOffers } from "@/lib/admin/storeForms";

const products = () => adminDb().collection("products");

/** Shows a change on the shop at once, instead of after the usual 15 minutes. */
export function refreshStore() {
  revalidateTag("catalogue", { expire: 0 });
  revalidateTag("offers", { expire: 0 });
  revalidatePath("/", "layout");
}

const row = (id, record) => {
  const form = toForm(record);
  return {
    id,
    slug: record.slug || "",
    name: form.name,
    category: form.category,
    image: form.images[0] || null,
    price: form.price,
    priceOnRequest: form.priceOnRequest,
    options: form.variants.length,
    stock: form.stock,
    weightGrams: form.weightGrams,
    box: form.box,
    featured: form.featured,
  };
};

export async function listProducts() {
  const snap = await products().get();
  return snap.docs.map((d) => row(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getProductForm(id) {
  const snap = await products().doc(id).get();
  if (!snap.exists) throw new CheckoutError("Product not found", 404);
  return { id, slug: snap.data().slug || "", form: toForm(snap.data()) };
}

export async function createProduct(input, actor) {
  const doc = buildNewProduct(input);
  const taken = await products().where("slug", "==", doc.slug).limit(1).get();
  if (!taken.empty) throw new CheckoutError("A product with this name already exists", 409, "DUPLICATE");
  const ref = products().doc();
  const batch = adminDb().batch();
  batch.set(ref, doc);
  writeLog({ by: actor, action: "product added", target: doc.name, changes: [{ field: "price", from: "", to: doc.price }, { field: "stock", from: "", to: doc.stock }] }, batch);
  await batch.commit();
  refreshStore();
  return { id: ref.id, slug: doc.slug };
}

async function saveOne(id, input, actor) {
  const ref = products().doc(id);
  // A transaction, so a sale happening at the same moment is not overwritten.
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new CheckoutError("Product not found", 404);
    const record = snap.data();
    const { set, remove, changes } = buildPatch(record, input);
    if (!changes.length) return false;
    const update = { ...set, updated_at: new Date().toISOString() };
    for (const field of remove) if (!(field in set)) update[field] = FieldValue.delete();
    tx.update(ref, update);
    writeLog({ by: actor, action: "product changed", target: record.name || id, changes }, tx);
    return true;
  });
}

export async function updateProduct(id, input, actor) {
  const changed = await saveOne(id, input, actor);
  if (changed) refreshStore();
  return { changed };
}

/** Stock and weight for many products at once: [{ id, stock?, weightGrams?, box? }] */
export async function updateMany(rows, actor) {
  if (!Array.isArray(rows) || !rows.length) throw new CheckoutError("Nothing to save", 400);
  if (rows.length > 400) throw new CheckoutError("Save at most 400 products at a time", 400);
  let changed = 0;
  const failed = [];
  for (const { id, stock, weightGrams, box } of rows) {
    const input = {};
    if (stock !== undefined) input.stock = stock;
    if (weightGrams !== undefined) input.weightGrams = weightGrams;
    if (box !== undefined) input.box = box;
    try {
      if (await saveOne(String(id), input, actor)) changed++;
    } catch (error) {
      failed.push({ id, message: error.message });
    }
  }
  if (changed) refreshStore();
  return { changed, failed };
}

export async function deleteProduct(id, actor) {
  const ref = products().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new CheckoutError("Product not found", 404);
  const batch = adminDb().batch();
  batch.delete(ref);
  writeLog({ by: actor, action: "product removed", target: snap.data().name || id, snapshot: { id, ...snap.data() } }, batch);
  await batch.commit();
  refreshStore();
}

export async function listCategories() {
  const snap = await adminDb().collection("categories").get();
  return snap.docs.map((d) => {
    const c = d.data();
    return {
      id: d.id,
      name: c.name || d.id,
      slug: c.slug || "",
      description: c.description || "",
      imageUrl: { desktop: c.imageUrl?.desktop || "", mobile: c.imageUrl?.mobile || "" },
      subcategories: (c.subcategories || []).map((s) => ({ name: s.name, slug: s.slug })),
    };
  });
}

export async function updateCategory(id, input, actor) {
  const ref = adminDb().collection("categories").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new CheckoutError("Category not found", 404);
  const current = snap.data();
  const inUse = await products().where("category", "==", current.name).get();
  const set = cleanCategory(current, input, inUse.docs.flatMap((d) => d.data().subcategories || []));
  const changes = Object.keys(set)
    .filter((k) => JSON.stringify(current[k] ?? null) !== JSON.stringify(set[k]))
    .map((k) => ({ field: k, from: current[k] ?? "", to: set[k] }));
  if (!changes.length) return { changed: false };
  const batch = adminDb().batch();
  batch.update(ref, set);
  writeLog({ by: actor, action: "category changed", target: current.name || id, changes }, batch);
  await batch.commit();
  refreshStore();
  return { changed: true };
}

export async function getOffersForAdmin() {
  const snap = await adminDb().collection("settings").doc("offers").get();
  const list = snap.exists ? snap.data().list : null;
  return Array.isArray(list) ? list : OFFERS;
}

export async function saveOffers(input, actor) {
  const list = cleanOffers(input);
  const before = await getOffersForAdmin();
  const describe = (l) => l.map((o) => `${o.title} ${o.discountPercent}% until ${o.endsAt.slice(0, 10)}`);
  const batch = adminDb().batch();
  batch.set(adminDb().collection("settings").doc("offers"), { list, updated_at: new Date().toISOString() });
  writeLog({ by: actor, action: "offers changed", target: "Offers", changes: [{ field: "offers", from: describe(before), to: describe(list) }] }, batch);
  await batch.commit();
  refreshStore();
  return list;
}
