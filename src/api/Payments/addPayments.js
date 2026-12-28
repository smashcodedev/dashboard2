import { serverTimestamp } from "firebase/firestore";
import { tracedWrite } from "../trace/tracedWrite";

/** Links sales to a payment status, saved together with the payment. */
export const saleStatus = (ids, paymentStatus) =>
  ids.map((id) => ({ collection: "sales", id: String(id), data: { paymentStatus } }));

export const addPayment = async (paymentData) => {
  const orderIds = Array.isArray(paymentData.orderIds) ? paymentData.orderIds : [];
  const { id } = await tracedWrite({
    tab: "Payments",
    action: "add",
    collection: "payments",
    data: {
      ...paymentData,
      amount: Number(paymentData.amount),
      orderIds,
      date: paymentData.date ? paymentData.date : serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    linked: () => saleStatus(orderIds, "Received"), // the payment and its sales: all or nothing
    notes: (before, after, count) => [count ? `${count} ${count === 1 ? "sale" : "sales"} marked as payment received.` : ""],
  });
  return { id, ...paymentData };
};
