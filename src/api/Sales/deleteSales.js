import { doc, getDoc } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";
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
    const lines = snap.exists()
      ? await saleChangeLines(snap.data(), null, { saleId, reason: reason || "Sale deleted" })
      : [];
    await tracedWrite({
      tab: "Sales",
      action: "delete",
      collection: "sales",
      id: saleId,
      extra: () => lines.map((data) => ({ collection: "stockMovements", data })), // same save: both or neither
    });
    return saleId;
  } catch (error) {
    console.error("Error deleting sale:", error.code || error.message);
    throw error;
  }
};
