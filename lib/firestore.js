// Firestore, kept apart from firebaseConfig so pages only download it when they
// read data. Re-exports just the functions the lazy callers need.
import app from "./firebaseConfig";
import { getFirestore } from "firebase/firestore";

export const db = getFirestore(app); // structured data: products, users, orders, carts
export {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
