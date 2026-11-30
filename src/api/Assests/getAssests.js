import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const fetchAssests = async () => {
  try {
    const inventoryRef = collection(db, "assests");
    // We sort by date by default so the newest items appear first
    const q = query(inventoryRef, orderBy("date", "desc"));

    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));
  } catch (error) {
    console.error("Error fetching assests:", error);
    throw error;
  }
};
