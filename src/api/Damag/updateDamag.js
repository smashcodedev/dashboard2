import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updateDamag = async (id, updatedData) => {
  try {
    const itemRef = doc(db, "damag", id);
    await updateDoc(itemRef, {
      ...updatedData,
      date: updatedData.date || new Date(), // optional: update date if needed
    });
    return { ...updatedData, id };
  } catch (error) {
    console.error("Error updating Damag:", error);
    throw error;
  }
};
