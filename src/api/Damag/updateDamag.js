import { tracedWrite } from "../trace/tracedWrite";

export const updateDamag = async (id, updatedData) => {
  await tracedWrite({
    tab: "Damage",
    action: "edit",
    collection: "damag",
    id,
    data: { ...updatedData, date: updatedData.date || new Date() },
  });
  return { ...updatedData, id };
};
