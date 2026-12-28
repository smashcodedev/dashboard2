import { serverTimestamp } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";
import { toDate } from "../../utils/pkTime";
import { validateMarketing } from "./validateMarketing";
import { endOfDay, startOfDay } from "../../pages/Marketing/utils/adRange";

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
    // optional order-date range used to auto-tag sales (start/end of day, or null)
    startDate: data.startDate ? startOfDay(data.startDate) : null,
    endDate: data.endDate ? endOfDay(data.endDate) : null,
    updatedAt: serverTimestamp(),
  };
  await tracedWrite({ tab: "Marketing", action: "edit", collection: "marketing", id, data: changes });
  return { id, ...changes };
};
