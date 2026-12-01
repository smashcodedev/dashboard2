import { collection, getDocs } from "firebase/firestore";
import { compareDates } from "../../utils/pkTime";
import { db } from "../../firebase/firebase";

export const fetchInventory = async () => {
  try {
    const inventoryRef = collection(db, "inventory");
    // We sort by date by default so the newest items appear first
    const querySnapshot = await getDocs(inventoryRef);
    
    // No "orderBy" here: it would silently skip any purchase that has no date. Sort in the app instead (missing dates last).
    return querySnapshot.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .sort((a, b) => compareDates(a.date, b.date, "desc"));
  } catch (error) {
    console.error("Error fetching inventory:", error);
    throw error;
  }
};