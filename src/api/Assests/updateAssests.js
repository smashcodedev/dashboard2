import { tracedWrite } from "../trace/tracedWrite";

export const updateAssests = async (id, updatedData) => {
  await tracedWrite({
    tab: "Inventory", subTab: "Assets",
    action: "edit",
    collection: "assests",
    id,
    data: { ...updatedData, date: updatedData.date || new Date() },
  });
  return { ...updatedData, id };
};
