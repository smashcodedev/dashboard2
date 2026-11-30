import { collection, getDocs, query } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const fetchMarketing = async () => {
  try {
    const inventoryRef = collection(db, "marketing");
    // We sort by date by default so the newest items appear first
    const q = query(inventoryRef);

    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));
  } catch (error) {
    console.error("Error fetching marketing:", error);
    throw error;
  }
};
