import { tracedWrite } from "../trace/tracedWrite";

export const addAssests = async (itemData) => {
  const { id } = await tracedWrite({
    tab: "Inventory", subTab: "Assets",
    action: "add",
    collection: "assests",
    data: { ...itemData, date: itemData.date || new Date() }, // make sure date is set
  });
  return { ...itemData, id };
};
