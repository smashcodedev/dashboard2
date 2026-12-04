import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { validateMarketing } from "./validateMarketing";
import { db } from "../../firebase/firebase";
import { normalizeMarketingInput } from "./normalizeMarketing";

export const addMarketing = async (input) => {
  const marketingData = normalizeMarketingInput(input);
  const errors = validateMarketing(marketingData, { requireDate: false });
  if (errors.length) throw new Error(errors.join(" "));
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
