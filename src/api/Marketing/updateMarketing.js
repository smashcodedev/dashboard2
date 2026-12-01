import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { toDate } from "../../utils/pkTime";
import { validateMarketing } from "./validateMarketing";

/** Edit one marketing (ad spend) entry. Same checks as adding: amount above 0, a valid date, type and Ad ID required. */
export const updateMarketing = async ({ id, ...data }) => {
  if (!id) throw new Error("Marketing entry id is required.");
  const errors = validateMarketing(data);
  if (errors.length) throw new Error(errors.join(" "));

  const changes = {
    expenseType: data.expenseType,
    adId: String(data.adId).trim(),
    amount: Number(data.amount),
    date: toDate(data.date), // saved as a real date (Pakistan moment picked in the form)
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, "marketing", id), changes);
    return { id, ...changes };
  } catch (error) {
    console.error("Error updating marketing:", error);
    throw error;
  }
};
