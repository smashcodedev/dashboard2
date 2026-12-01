import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { buildSaleUpdate } from "./buildSaleUpdate";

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

  const { normalizedUpdates, calculated } = buildSaleUpdate(snap.data(), updates, COSTING_CONFIG, { keepCost });

  // Persist both the changed inputs and the calculated outputs
  await updateDoc(saleRef, { ...normalizedUpdates, ...calculated });

  return { id: saleId, ...normalizedUpdates, ...calculated };
};
