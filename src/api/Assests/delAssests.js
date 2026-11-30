import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const deleteAssests = async (saleId) => {
  try {
    if (!saleId) throw new Error("Sale ID is required");

    const saleRef = doc(db, "assests", saleId);
    await deleteDoc(saleRef);

    return saleId; 
  } catch (error) {
    console.error("Error deleting assests:", error);
    throw error;
  }
};
