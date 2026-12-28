import { doc, getDoc, serverTimestamp } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";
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
    const lines = snap.exists()
      ? await purchaseChangeLines(snap.data(), { ...snap.data(), ...dataToUpdate }, { id, reason })
      : [];
    await tracedWrite({
      tab: "Inventory",
      action: "edit",
      collection: "inventory",
      id,
      data: dataToUpdate,
      extra: () => lines.map((data) => ({ collection: "stockMovements", data })), // same save: both or neither
    });
    return { id, ...dataToUpdate };
  } catch (error) {
    console.error("Error updating inventory:", error);
    throw error;
  }
};
