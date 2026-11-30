import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addMarketing = async (marketingData) => {
  try {
    const marketingRef = collection(db, "marketing");

    // Spread the data and add server timestamp
    const docRef = await addDoc(marketingRef, {
      ...marketingData,
      amount: Number(marketingData.amount),
      date: marketingData.date ? marketingData.date : serverTimestamp(), // if date not provided, use server time
      createdAt: serverTimestamp(), // always store creation time
    });

    return { id: docRef.id, ...marketingData };
  } catch (error) {
    console.error("Error adding marketing data:", error);
    throw error;
  }
};
