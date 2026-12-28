import { tracedWrite } from "../trace/tracedWrite";
import { saleStatus } from "./addPayments";

export const deletePayments = async (paymentId) => {
  if (!paymentId) throw new Error("Payment ID is required");
  await tracedWrite({
    tab: "Payments",
    action: "delete",
    collection: "payments",
    id: paymentId,
    // all linked sales go back to Pending in the same save
    linked: (before) => saleStatus(Array.isArray(before.orderIds) ? before.orderIds : [], "Pending"),
    notes: (before, after, count) => [count ? `${count} ${count === 1 ? "sale" : "sales"} set back to payment pending.` : ""],
  });
  return paymentId;
};
