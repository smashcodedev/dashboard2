import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const deleteMarketing = async (marketingId) => {
  try {
    if (!marketingId) throw new Error("Sale ID is required");

    const saleRef = doc(db, "marketing", marketingId);
    await deleteDoc(saleRef);

    return marketingId;
  } catch (error) {
    console.error("Error deleting Marketing:", error);
    throw error;
  }
};
