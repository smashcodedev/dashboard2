import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const deleteDamag = async (saleId) => {
  try {
    if (!saleId) throw new Error("Sale ID is required");

    const saleRef = doc(db, "damag", saleId);
    await deleteDoc(saleRef);

    return saleId; 
  } catch (error) {
    console.error("Error deleting damag:", error);
    throw error;
  }
};
