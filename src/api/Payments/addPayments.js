// import { collection, addDoc, serverTimestamp } from "firebase/firestore";
// import { db } from "../../firebase/firebase";

// export const addPayment = async (paymentData) => {
//   console.log(paymentData)
//   try {
//     const paymentsRef = collection(db, "payments");

//     const docRef = await addDoc(paymentsRef, {
//       ...paymentData,
//       amount: Number(paymentData.amount),
//       paymentsToBeReceived: Number(paymentData.paymentsToBeReceived || 0),
//       orderIds: Array.isArray(paymentData.orderIds)
//         ? paymentData.orderIds
//         : [],
//       date: paymentData.date ? paymentData.date : serverTimestamp(),
//       createdAt: serverTimestamp(),
//     });

//     return { id: docRef.id, ...paymentData };
//   } catch (error) {
//     console.error("Error adding payment data:", error);
//     throw error;
//   }
// };


import { collection, addDoc, serverTimestamp, doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addPayment = async (paymentData) => {
  console.log("Payment Data:", paymentData);

  try {
    const paymentsRef = collection(db, "payments");

    // 1️⃣ Add payment document
    const docRef = await addDoc(paymentsRef, {
      ...paymentData,
      amount: Number(paymentData.amount),
      orderIds: Array.isArray(paymentData.orderIds) ? paymentData.orderIds : [],
      date: paymentData.date ? paymentData.date : serverTimestamp(),
      createdAt: serverTimestamp(),
    });

    console.log("Payment added with ID:", docRef.id);

    // 2️⃣ Update each sale document's paymentStatus
    const updates = paymentData.orderIds.map(async (saleId) => {
      const saleRef = doc(db, "sales", saleId);
      await updateDoc(saleRef, { paymentStatus: "Received" });
    });

    await Promise.all(updates); // wait for all updates
    console.log("All related sales updated to Received ✅");

    return { id: docRef.id, ...paymentData };
  } catch (error) {
    console.error("Error adding payment data:", error);
    throw error;
  }
};
