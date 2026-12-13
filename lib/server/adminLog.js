/** Who changed what in the admin panel (collection admin_log; server only). */
import { adminDb } from "./firebaseAdmin";

const trim = (v) => {
  const s = JSON.stringify(v ?? null);
  return s.length > 1500 ? `${s.slice(0, 1500)}…` : JSON.parse(s);
};

/**
 * Adds the entry to a batch or transaction when one is given, so a change and
 * its record are saved together.
 */
export function writeLog({ by, action, target, changes = [], snapshot = null }, writer = null) {
  const ref = adminDb().collection("admin_log").doc();
  const entry = {
    at: new Date().toISOString(),
    by,
    action,
    target,
    changes: changes.map((c) => ({ field: c.field, from: trim(c.from), to: trim(c.to) })),
    // a removed item is kept whole, so it can be put back
    ...(snapshot ? { snapshot: JSON.stringify(snapshot).slice(0, 200_000) } : {}),
  };
  if (writer) writer.set(ref, entry);
  else return ref.set(entry);
}

export async function readLog(before = null, limit = 100) {
  let query = adminDb().collection("admin_log").orderBy("at", "desc");
  if (before) query = query.startAfter(before);
  const snap = await query.limit(limit).get();
  const entries = snap.docs.map((d) => {
    const { snapshot, ...rest } = d.data();
    return { id: d.id, ...rest };
  });
  return { entries, next: snap.size === limit ? entries[entries.length - 1].at : null };
}
