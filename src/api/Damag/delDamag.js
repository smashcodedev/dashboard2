import { tracedWrite } from "../trace/tracedWrite";

export const deleteDamag = async (id) => {
  if (!id) throw new Error("Item ID is required");
  await tracedWrite({ tab: "Damage", action: "delete", collection: "damag", id });
  return id;
};
