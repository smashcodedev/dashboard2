import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";


export const deleteInventoryItem = async (id) => {
  try {
    const itemRef = doc(db, "inventory", id);
    await deleteDoc(itemRef);
    return id;
  } catch (error) {
    console.error("Error deleting inventory item:", error);
    throw error;
  }
};
