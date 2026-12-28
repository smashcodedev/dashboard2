import { tracedWrite } from "../trace/tracedWrite";

export const addDamag = async (itemData) => {
  const { id } = await tracedWrite({
    tab: "Damage",
    action: "add",
    collection: "damag",
    data: { ...itemData, date: itemData.date || new Date() }, // make sure date is set
  });
  return { ...itemData, id };
};
