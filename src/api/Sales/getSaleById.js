import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const fetchSaleById = async (id) => {
  try {
    const docRef = doc(db, "sales", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        id: docSnap.id,
      };
    } else {
      console.log("No such sale found!");
      return null;
    }
  } catch (error) {
    console.error("Error fetching Sale:", error);
    throw error;
  }
};