import { collection, addDoc, doc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { purchaseChangeLines } from "../StockHistory/stockLines";

export const addInventory = async (inventoryData) => {
  try {
    const ref = doc(collection(db, "inventory")); // id first, so the history line can point at it
    const record = {
      ...inventoryData,
      unitsPurchased: Number(inventoryData.unitsPurchased),
      unitCost: Number(inventoryData.unitCost),
      totalCost: Number(inventoryData.totalCost),
      date: new Date(inventoryData.date),
      createdAt: serverTimestamp(),
    };
    const lines = await purchaseChangeLines(null, record, { id: ref.id });
    const batch = writeBatch(db);
    batch.set(ref, record);
    lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l)); // same save: both or neither
    await batch.commit();
    return { id: ref.id, ...inventoryData };
  } catch (error) {
    console.error("Error adding inventory:", error);
    throw error;
  }
};
