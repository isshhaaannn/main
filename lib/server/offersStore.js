/**
 * The offers saved in admin (settings/offers). Null until first saved, or when
 * the service account is missing: lib/offers.js then uses its built-in list.
 */
import { unstable_cache } from "next/cache";
import { setOffers } from "@/lib/offers";
import { adminDb, isAdminConfigured } from "./firebaseAdmin";

const readSaved = unstable_cache(
  async () => {
    const snap = await adminDb().collection("settings").doc("offers").get();
    const list = snap.exists ? snap.data().list : null;
    return Array.isArray(list) ? list : null;
  },
  ["offers-v1"],
  { revalidate: 900, tags: ["offers"] }
);

/** Loads the saved offers for this request and returns them. */
export async function loadOffers() {
  if (!isAdminConfigured()) return null;
  try {
    const list = await readSaved();
    setOffers(list);
    return list;
  } catch (error) {
    console.error("offers:", error.message);
    return null;
  }
}
