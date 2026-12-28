import { tracedWrite } from "../trace/tracedWrite";

export const updateThing = async (id, updatedData) => {
  await tracedWrite({
    tab: "Inventory", subTab: "Sub-inventory",
    action: "edit",
    collection: "things",
    id,
    data: { ...updatedData, date: updatedData.date || new Date() },
  });
  return { ...updatedData, id };
};
