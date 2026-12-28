import { serverTimestamp } from "firebase/firestore";
import { newId } from "../trace/store";
import { tracedWrite } from "../trace/tracedWrite";
import { purchaseChangeLines } from "../StockHistory/stockLines";

export const addInventory = async (inventoryData) => {
  try {
    const id = newId("inventory"); // id first, so the history line can point at it
    const record = {
      ...inventoryData,
      unitsPurchased: Number(inventoryData.unitsPurchased),
      unitCost: Number(inventoryData.unitCost),
      totalCost: Number(inventoryData.totalCost),
      date: new Date(inventoryData.date),
      createdAt: serverTimestamp(),
    };
    const lines = await purchaseChangeLines(null, record, { id });
    await tracedWrite({
      tab: "Inventory",
      action: "add",
      collection: "inventory",
      fixedId: id,
      data: record,
      extra: () => lines.map((data) => ({ collection: "stockMovements", data })), // same save: both or neither
    });
    return { id, ...inventoryData };
  } catch (error) {
    console.error("Error adding inventory:", error);
    throw error;
  }
};
