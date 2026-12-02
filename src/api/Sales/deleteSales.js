import { doc, getDoc, collection, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { saleChangeLines } from "../StockHistory/stockLines";

/** Delete a sale. If the sale had taken stock, the stock lines that put it back are saved in the same step (reason required then). */
export const deleteSale = async (arg) => {
  try {
    const saleId = typeof arg === "object" ? arg?.saleId : arg;
    const reason = typeof arg === "object" ? arg?.reason || "" : "";
    if (!saleId) throw new Error("Sale ID is required");

    const saleRef = doc(db, "sales", saleId);
    const snap = await getDoc(saleRef);
    const batch = writeBatch(db);
    if (snap.exists()) {
      const lines = await saleChangeLines(snap.data(), null, { saleId, reason: reason || "Sale deleted" });
      lines.forEach((l) => batch.set(doc(collection(db, "stockMovements")), l));
    }
    batch.delete(saleRef);
    await batch.commit();
    return saleId;
  } catch (error) {
    console.error("Error deleting sale:", error);
    throw error;
  }
};
