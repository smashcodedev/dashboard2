import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updateThing = async (id, updatedData) => {
  try {
    const itemRef = doc(db, "things", id);
    await updateDoc(itemRef, {
      ...updatedData,
      date: updatedData.date || new Date(), // optional: update date if needed
    });
    return { ...updatedData, id };
  } catch (error) {
    console.error("Error updating Thing:", error);
    throw error;
  }
};
