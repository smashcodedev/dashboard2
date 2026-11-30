import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addInventory = async (inventoryData) => {
  try {
    const inventoryRef = collection(db, "inventory");
    
    // We spread the data and add a server-side timestamp
    const docRef = await addDoc(inventoryRef, {
      ...inventoryData,
      // Ensure numeric values are actually stored as Numbers
      unitsPurchased: Number(inventoryData.unitsPurchased),
      unitCost: Number(inventoryData.unitCost),
      totalCost: Number(inventoryData.totalCost),
      date: new Date(inventoryData.date), // Best practice: Use Firebase server time
      createdAt: serverTimestamp() 
    });

    return { id: docRef.id, ...inventoryData };
  } catch (error) {
    console.error("Error adding inventory:", error);
    throw error;
  }
};