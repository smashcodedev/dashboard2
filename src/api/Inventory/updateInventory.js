import { doc, getDoc, collection, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { purchaseChangeLines } from "../StockHistory/stockLines";

/** Edit a purchase. If the product or the units change, the history gets a line (a reason is required then). */
export const updateInventory = async ({ id, reason = "", ...updateData }) => {
  try {
    const docRef = doc(db, "inventory", id);
    const dataToUpdate = {
      ...updateData,
      unitsPurchased: Number(updateData.unitsPurchased),
      unitCost: Number(updateData.unitCost),
      totalCost: Number(updateData.totalCost),
      lastUpdated: serverTimestamp(),
    };
    const snap = await getDoc(docRef);
    const batch = writeBatch(db);
    if (snap.exists()) {
      const lines = await purchaseChangeLines(snap.data(), { ...snap.data(), ...dataToUpdate }, { id, reason });
      lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l));
    }
    batch.update(docRef, dataToUpdate);
    await batch.commit();
    return { id, ...dataToUpdate };
  } catch (error) {
    console.error("Error updating inventory:", error);
    throw error;
  }
};
