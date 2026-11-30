import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addCosting = async (data) => {
  try {
    const transformed = {
      effectiveFrom: new Date(data.effectiveFrom), // convert ISO string to Date
      product: data.productName || "", // ensure string
      cost: String(data.cost || ""), // always string
    };

    await addDoc(collection(db, "costing"), {
      ...transformed,
      createdAt: serverTimestamp(),
    });


    alert("Costing saved successfully!");
  } catch (err) {
    console.error(err);
    alert("Error saving costing. Check console.");

    throw err;
  }
};
