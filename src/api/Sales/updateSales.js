import { doc, getDoc, collection, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { buildSaleUpdate } from "./buildSaleUpdate";
import { saleChangeLines } from "../StockHistory/stockLines";
import { buildStatusHistoryRow, STATUS_HISTORY_COLLECTION } from "./statusHistory";

/**
 * Save an edit of a sale that CHANGES its money (price, quantity, product, platform, date, fees ...) and
 * work out the cost and profit again. (Edits that do not change money go through updateSaleSimple, which never recalculates.)
 * keepCost: true saves the change but leaves the saved product cost and design cost exactly as they were.
 */
export const updateSalesRecord = async ({ saleId, COSTING_CONFIG, keepCost = false, ...updates }) => {
  if (!saleId) throw new Error("Sale ID is required");

  const saleRef = doc(db, "sales", saleId);
  const snap = await getDoc(saleRef);
  if (!snap.exists()) throw new Error("Sale not found");

  if (String(snap.data().productType || "").startsWith("Crochet"))
    throw new Error("Crochet is retired: the cost of an old crochet sale can no longer be recalculated, so its money fields are locked. Other fields can still be edited.");

  const { normalizedUpdates, calculated } = buildSaleUpdate(snap.data(), updates, COSTING_CONFIG, { keepCost });

  // Persist both the changed inputs and the calculated outputs
  const batch = writeBatch(db);
  const lines = await saleChangeLines(snap.data(), { ...snap.data(), ...normalizedUpdates }, { saleId, reason: "Sale edited (quantity, product or status)" });
  lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l)); // same save as the edit
  if (normalizedUpdates.orderStatus) {
    const row = buildStatusHistoryRow({ saleId, sale: snap.data(), newStatus: normalizedUpdates.orderStatus });
    if (row) batch.set(doc(collection(db, STATUS_HISTORY_COLLECTION)), row);
  }
  batch.update(saleRef, { ...normalizedUpdates, ...calculated });
  await batch.commit();

  return { id: saleId, ...normalizedUpdates, ...calculated };
};
