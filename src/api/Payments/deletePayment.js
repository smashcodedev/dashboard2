import { doc, deleteDoc, getDoc, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const deletePayments = async (paymentId) => {
  try {
    if (!paymentId) throw new Error("Payment ID is required");

    const paymentRef = doc(db, "payments", paymentId);

    // 1️⃣ Get payment document first
    const paymentSnap = await getDoc(paymentRef);

    if (!paymentSnap.exists()) {
      throw new Error("Payment not found");
    }

    const paymentData = paymentSnap.data();
    const orderIds = Array.isArray(paymentData.orderIds)
      ? paymentData.orderIds
      : [];

    // 2️⃣ Create batch (IMPORTANT)
    const batch = writeBatch(db);

    // 3️⃣ Update all linked sales back to Pending
    orderIds.forEach((saleId) => {
      const saleRef = doc(db, "sales", saleId);
      batch.update(saleRef, { paymentStatus: "Pending" });
    });

    // 4️⃣ Delete payment in SAME batch
    batch.delete(paymentRef);

    // 5️⃣ Commit
    await batch.commit();

    console.log("Payment deleted and sales reset to Pending");

    return paymentId;
  } catch (error) {
    console.error("Error deleting Payments:", error);
    throw error;
  }
};