/**
 * Every server read of the product collection. With the service account set,
 * it reads with Firebase Admin, so the database rules can close products to
 * browsers. Without it, it reads the way a browser would.
 */
import { adminDb, isAdminConfigured } from "./firebaseAdmin";
import { shapeProduct } from "@/lib/services/productService";

const PRODUCTS = "products";

/** Every product record, as stored: [{ id, ...fields }]. */
export async function readAllProducts() {
  if (isAdminConfigured()) {
    const snap = await adminDb().collection(PRODUCTS).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const { db, collection, getDocs } = await import("@/lib/firestore");
  const snap = await getDocs(collection(db, PRODUCTS));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

const plain = (product) => (product ? JSON.parse(JSON.stringify(product)) : null);

/** One product by its document id, shaped as the site shows it, or null. */
export async function readProductById(id) {
  if (isAdminConfigured()) {
    const snap = await adminDb().collection(PRODUCTS).doc(id).get();
    return snap.exists ? plain(shapeProduct(snap.id, snap.data())) : null;
  }
  const { db, doc, getDoc } = await import("@/lib/firestore");
  const snap = await getDoc(doc(db, PRODUCTS, id));
  return snap.exists() ? plain(shapeProduct(snap.id, snap.data())) : null;
}

/** One product by its address, or null. */
export async function readProductBySlug(slug) {
  if (isAdminConfigured()) {
    const snap = await adminDb().collection(PRODUCTS).where("slug", "==", slug).limit(1).get();
    return snap.empty ? null : plain(shapeProduct(snap.docs[0].id, snap.docs[0].data()));
  }
  const { db, collection, getDocs, limit, query, where } = await import("@/lib/firestore");
  const snap = await getDocs(query(collection(db, PRODUCTS), where("slug", "==", slug), limit(1)));
  return snap.empty ? null : plain(shapeProduct(snap.docs[0].id, snap.docs[0].data()));
}
