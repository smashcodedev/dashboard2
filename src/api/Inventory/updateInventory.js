import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updateInventory = async ({ id, ...updateData }) => {
  try {
    // Reference the specific document by its ID
    const docRef = doc(db, "inventory", id);

    // Filter out id from the data we send back to Firestore
    const dataToUpdate = {
      ...updateData,
      unitsPurchased: Number(updateData.unitsPurchased),
      unitCost: Number(updateData.unitCost),
      totalCost: Number(updateData.totalCost),
      lastUpdated: serverTimestamp(), // Track when it was modified
    };

    await updateDoc(docRef, dataToUpdate);
    return { id, ...dataToUpdate };
  } catch (error) {
    console.error("Error updating inventory:", error);
    throw error;
  }
};
