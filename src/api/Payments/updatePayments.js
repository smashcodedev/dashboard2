import { tracedWrite } from "../trace/tracedWrite";
import { saleStatus } from "./addPayments";

export const updatePayment = async ({ paymentId, updatedData, previousOrderIds = [] }) => {
  if (!paymentId) throw new Error("Payment ID is required");

  // Ensure all IDs are strings
  const newOrderIds = Array.isArray(updatedData.orderIds) ? updatedData.orderIds.map(String) : [];
  const prevIds = Array.isArray(previousOrderIds) ? previousOrderIds.map(String) : [];

  await tracedWrite({
    tab: "Payments",
    action: "edit",
    collection: "payments",
    id: paymentId,
    data: { ...updatedData, orderIds: newOrderIds, amount: Number(updatedData.amount), updatedAt: new Date() },
    linked: () => [
      ...saleStatus(newOrderIds.filter((id) => !prevIds.includes(id)), "Received"),
      ...saleStatus(prevIds.filter((id) => !newOrderIds.includes(id)), "Pending"),
    ],
  });

  return { success: true };
};
