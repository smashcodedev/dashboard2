import { tracedWrite } from "../trace/tracedWrite";

export const deleteMarketing = async (id) => {
  if (!id) throw new Error("Item ID is required");
  await tracedWrite({ tab: "Marketing", action: "delete", collection: "marketing", id });
  return id;
};
