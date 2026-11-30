import { addDoc, collection } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addAssests = async (itemData) => {
  try {
    const inventoryRef = collection(db, "assests");
    const newDoc = await addDoc(inventoryRef, {
      ...itemData,
      date: itemData.date || new Date(), // make sure date is set
    });
    return { ...itemData, id: newDoc.id };
  } catch (error) {
    console.error("Error adding Assests:", error);
    throw error;
  }
};
