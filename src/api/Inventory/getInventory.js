import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const fetchInventory = async () => {
  try {
    const inventoryRef = collection(db, "inventory");
    // We sort by date by default so the newest items appear first
    const q = query(inventoryRef, orderBy("date", "desc"));
    
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id 
    }));
  } catch (error) {
    console.error("Error fetching inventory:", error);
    throw error;
  }
};