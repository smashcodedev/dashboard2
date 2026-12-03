import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { normalizeMarketingInput } from "./normalizeMarketing";

export const addMarketing = async (marketingData) => {
  const data = normalizeMarketingInput(marketingData);

  try {
    const marketingRef = collection(db, "marketing");

    const docRef = await addDoc(marketingRef, {
      ...data,
      date: data.date ? data.date : serverTimestamp(), // if date not provided, use server time
      createdAt: serverTimestamp(), // always store creation time
    });

    return { id: docRef.id, ...data };
  } catch (error) {
    console.error("Error adding marketing data:", error);
    throw error;
  }
};
