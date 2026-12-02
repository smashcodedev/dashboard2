import { doc, writeBatch, Timestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

const toStored = (field, v) => (v instanceof Date ? Timestamp.fromDate(v) : v);

/** Writes the approved changes in small batches. Returns { written, restore } where restore holds each changed field's old value. */
export async function applyFixes(changes, { batchSize = 400 } = {}) {
  let written = 0;
  const restore = [];
  for (let i = 0; i < changes.length; i += batchSize) {
    const batch = writeBatch(db);
    changes.slice(i, i + batchSize).forEach((c) => {
      const data = {};
      Object.entries(c.changes).forEach(([f, v]) => (data[f] = toStored(f, v)));
      batch.update(doc(db, "sales", c.id), data);
      restore.push({ id: c.id, orderId: c.orderId, old: c.old });
    });
    await batch.commit();
    written += Math.min(batchSize, changes.length - i);
  }
  return { written, restore };
}

/** Puts the old values back from a restore list (number dates go back as numbers). */
export async function restoreFixes(restore, { batchSize = 400 } = {}) {
  for (let i = 0; i < restore.length; i += batchSize) {
    const batch = writeBatch(db);
    restore.slice(i, i + batchSize).forEach((r) => batch.update(doc(db, "sales", r.id), r.old));
    await batch.commit();
  }
  return restore.length;
}
