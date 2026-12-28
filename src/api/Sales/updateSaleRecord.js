// api/Sales/updateSaleSimple.js
import { doc, getDoc } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";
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
  const extra = [];
  if (touchesStock) {
    const snap = await getDoc(saleRef);
    if (snap.exists()) {
      const oldSale = snap.data();
      const lines = await saleChangeLines(oldSale, { ...oldSale, ...validUpdates }, { saleId });
      lines.forEach((data) => extra.push({ collection: "stockMovements", data })); // same save as the change: both or neither
      // a real status change also adds one Status History row (never edited or deleted); the status field itself still updates as before
      const historyRow = buildStatusHistoryRow({ saleId, sale: oldSale, newStatus: validUpdates.orderStatus });
      if (historyRow) extra.push({ collection: STATUS_HISTORY_COLLECTION, data: historyRow });
    }
  }
  await tracedWrite({
    tab: "Sales",
    action: "edit",
    collection: "sales",
    id: saleId,
    data: validUpdates,
    extra: () => extra,
  });

  return { id: saleId, ...validUpdates };
};
