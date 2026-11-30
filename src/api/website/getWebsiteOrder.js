import { collection, getDocs, } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const fetchWebsiteOrder = async () => {
  try {
    const inventoryRef = collection(db, "ordersFromWebsite");

    // no query, just get all docs
    const querySnapshot = await getDocs(inventoryRef);

    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));
  } catch (error) {
    console.error("Error fetching Website Orders:", error);
    throw error;
  }
};
