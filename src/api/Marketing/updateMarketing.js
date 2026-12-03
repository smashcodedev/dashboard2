import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { normalizeMarketingInput } from "./normalizeMarketing";

export const updateMarketing = async ({ id, ...marketingData }) => {
  if (!id) throw new Error("Marketing ID is required");
  // Never write the document id or createdAt back into the document
  // eslint-disable-next-line no-unused-vars
  const { createdAt, ...rest } = marketingData;
  const data = normalizeMarketingInput(rest);

  try {
    await updateDoc(doc(db, "marketing", id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    return { id, ...data };
  } catch (error) {
    console.error("Error updating marketing data:", error);
    throw error;
  }
};
