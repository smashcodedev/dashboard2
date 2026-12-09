// api/Sales/updateSaleSimple.js
import { doc, getDoc, writeBatch, collection } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { saleChangeLines } from "../StockHistory/stockLines";
import { STATUS_HISTORY_COLLECTION, buildStatusHistoryRow } from "./statusHistory";

const STOCK_FIELDS = ["orderStatus", "quantity", "productType", "productCondition", "damageCost"];

export const updateSaleSimple = async ({ saleId, ...updates }) => {
  if (!saleId) throw new Error("Sale ID is required");

  const saleRef = doc(db, "sales", saleId);

  // Remove undefined fields
  const validUpdates = {};
  Object.keys(updates).forEach((key) => {
    if (updates[key] !== undefined) validUpdates[key] = updates[key];
  });

  const touchesStock = STOCK_FIELDS.some((f) => f in validUpdates);
  const batch = writeBatch(db);
  if (touchesStock) {
    const snap = await getDoc(saleRef);
    if (snap.exists()) {
      const oldSale = snap.data();
      const lines = await saleChangeLines(oldSale, { ...oldSale, ...validUpdates }, { saleId });
      lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l)); // same save as the change: both or neither
      // a real status change also adds one Status History row (never edited or deleted); the status field itself still updates as before
      const historyRow = buildStatusHistoryRow({ saleId, sale: oldSale, newStatus: validUpdates.orderStatus });
      if (historyRow) batch.set(doc(collection(db, STATUS_HISTORY_COLLECTION)), historyRow);
    }
  }
  batch.update(saleRef, validUpdates);
  await batch.commit();

  return { id: saleId, ...validUpdates };
};
