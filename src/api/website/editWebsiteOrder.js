import { tracedWrite } from "../trace/tracedWrite";

export const updateWebsiteOrder = async ({ id, active }) => {
  if (!id) throw new Error("Missing order id");

  await tracedWrite({
    tab: "Website orders",
    action: "edit",
    collection: "ordersFromWebsite",
    id,
    data: { active: active, updatedAt: new Date() },
  });

  return true;
};
