import { doc, getDoc } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";
import { db } from "../../firebase/firebase";
import { purchaseChangeLines } from "../StockHistory/stockLines";

/** Delete a purchase: the stock it added is taken out again, with a history line (reason required). arg = id or { id, reason }. */
export const deleteInventoryItem = async (arg) => {
  try {
    const id = typeof arg === "object" ? arg.id : arg;
    const reason = typeof arg === "object" ? arg.reason || "" : "";
    const itemRef = doc(db, "inventory", id);
    const snap = await getDoc(itemRef);
    const lines = snap.exists()
      ? await purchaseChangeLines(snap.data(), null, { id, reason: reason || "Purchase deleted" })
      : [];
    await tracedWrite({
      tab: "Inventory",
      action: "delete",
      collection: "inventory",
      id,
      extra: () => lines.map((data) => ({ collection: "stockMovements", data })), // same save: both or neither
    });
    return id;
  } catch (error) {
    console.error("Error deleting inventory item:", error);
    throw error;
  }
};
