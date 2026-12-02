import { collection, doc, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";

/** Save several Stock History lines together (all or nothing). `lines` come from buildMovementLine. */
export const addStockMovements = async (lines) => {
  if (!Array.isArray(lines) || lines.length === 0) return [];
  const batch = writeBatch(db);
  const refs = lines.map((l) => {
    const ref = doc(collection(db, "stockMovements"));
    batch.set(ref, l);
    return ref;
  });
  await batch.commit();
  return refs.map((r) => r.id);
};
