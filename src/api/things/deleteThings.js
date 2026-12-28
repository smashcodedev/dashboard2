import { tracedWrite } from "../trace/tracedWrite";

export const deleteThings = async (id) => {
  if (!id) throw new Error("Item ID is required");
  await tracedWrite({ tab: "Inventory", subTab: "Sub-inventory", action: "delete", collection: "things", id });
  return id;
};
