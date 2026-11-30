import { addDoc, collection } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addDamag = async (itemData) => {
  try {
    const inventoryRef = collection(db, "damag");
    const newDoc = await addDoc(inventoryRef, {
      ...itemData,
      date: itemData.date || new Date(), // make sure date is set
    });
    return { ...itemData, id: newDoc.id };
  } catch (error) {
    console.error("Error adding Damage:", error);
    throw error;
  }
};
