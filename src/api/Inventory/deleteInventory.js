import { doc, getDoc, collection, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { purchaseChangeLines } from "../StockHistory/stockLines";

/** Delete a purchase: the stock it added is taken out again, with a history line (reason required). arg = id or { id, reason }. */
export const deleteInventoryItem = async (arg) => {
  try {
    const id = typeof arg === "object" ? arg.id : arg;
    const reason = typeof arg === "object" ? arg.reason || "" : "";
    const itemRef = doc(db, "inventory", id);
    const snap = await getDoc(itemRef);
    const batch = writeBatch(db);
    if (snap.exists()) {
      const lines = await purchaseChangeLines(snap.data(), null, { id, reason: reason || "Purchase deleted" });
      lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l));
    }
    batch.delete(itemRef);
    await batch.commit();
    return id;
  } catch (error) {
    console.error("Error deleting inventory item:", error);
    throw error;
  }
};
