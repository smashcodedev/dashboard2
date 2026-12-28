import { tracedWrite } from "../trace/tracedWrite";

export const addThing = async (itemData) => {
  const { id } = await tracedWrite({
    tab: "Inventory", subTab: "Sub-inventory",
    action: "add",
    collection: "things",
    data: { ...itemData, date: itemData.date || new Date() }, // make sure date is set
  });
  return { ...itemData, id };
};
