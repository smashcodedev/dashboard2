import { serverTimestamp } from "firebase/firestore";
import { validateMarketing } from "./validateMarketing";
import { tracedWrite } from "../trace/tracedWrite";
import { normalizeMarketingInput } from "./normalizeMarketing";

export const addMarketing = async (input) => {
  const marketingData = normalizeMarketingInput(input);
  const errors = validateMarketing(marketingData, { requireDate: false });
  if (errors.length) throw new Error(errors.join(" "));
  // Spread the data and add server timestamp
  const { id } = await tracedWrite({
    tab: "Marketing",
    action: "add",
    collection: "marketing",
    data: {
      ...marketingData,
      amount: Number(marketingData.amount),
      date: marketingData.date ? marketingData.date : serverTimestamp(), // if date not provided, use server time
      createdAt: serverTimestamp(), // always store creation time
    },
  });
  return { id, ...marketingData };
};
