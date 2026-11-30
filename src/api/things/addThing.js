import { addDoc, collection } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addThing = async (itemData) => {
  try {
    const inventoryRef = collection(db, "things");
    const newDoc = await addDoc(inventoryRef, {
      ...itemData,
      date: itemData.date || new Date(), // make sure date is set
    });
    return { ...itemData, id: newDoc.id };
  } catch (error) {
    console.error("Error adding Thing:", error);
    throw error;
  }
};
