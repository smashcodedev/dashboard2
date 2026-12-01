import { collection, getDocs } from "firebase/firestore";
import { compareDates } from "../../utils/pkTime";
import { db } from "../../firebase/firebase";

export const fetchSales = async () => {
  try {
    const inventoryRef = collection(db, "sales");
    // We sort by date by default so the newest items appear first
    const querySnapshot = await getDocs(inventoryRef);
    
    // No "orderBy" here: it would silently skip any sale that has no date. Sort in the app instead (missing dates last).
    return querySnapshot.docs
      .map((d) => ({ ...d.data(), id: d.id }))
      .sort((a, b) => compareDates(a.date, b.date, "desc"));
  } catch (error) {
    console.error("Error fetching Sales:", error);
    throw error;
  }
};