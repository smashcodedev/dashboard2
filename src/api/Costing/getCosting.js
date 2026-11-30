import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase/firebase";


export const getCosting = async () => {
  try {
    const costingRef = collection(db, "costing");

    // Optional: order by effectiveFrom
    const q = query(costingRef, orderBy("effectiveFrom", "asc"));

    const querySnapshot = await getDocs(q);

    const costingData = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return costingData;
  } catch (err) {
    console.error("Error fetching costing configs:", err);
    return [];
  }
};
