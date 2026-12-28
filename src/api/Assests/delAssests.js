import { tracedWrite } from "../trace/tracedWrite";

export const deleteAssests = async (id) => {
  if (!id) throw new Error("Item ID is required");
  await tracedWrite({ tab: "Inventory", subTab: "Assets", action: "delete", collection: "assests", id });
  return id;
};
