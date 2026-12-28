import { serverTimestamp } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";

export const addCosting = async (data) => {
  try {
    const transformed = {
      effectiveFrom: new Date(data.effectiveFrom), // convert ISO string to Date
      product: data.productName || "", // ensure string
      cost: String(data.cost || ""), // always string
    };

    await tracedWrite({
      tab: "Inventory",
      action: "add",
      collection: "costing",
      data: { ...transformed, createdAt: serverTimestamp() },
    });


    alert("Costing saved successfully!");
  } catch (err) {
    console.error(err);
    alert("Error saving costing. Check console.");

    throw err;
  }
};
