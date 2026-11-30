

// export const updatePayment = async ({paymentId,updatedData }) => {
//   console.log(paymentId)
//   console.log(updatedData)
//   try {
//     if (!paymentId) throw new Error("Payment ID is required");

//     const paymentRef = doc(db, "payments", paymentId);

//     // Ensure orderIds is always an array if provided
//     const dataToUpdate = {
//       ...updatedData,
//       orderIds: Array.isArray(updatedData.orderIds)
//         ? updatedData.orderIds
//         : updatedData.orderIds
//         ? [updatedData.orderIds]
//         : [],
//       updatedAt: new Date(), // optional: track when updated
//     };

//     await updateDoc(paymentRef, dataToUpdate);

//     return { success: true };
//   } catch (error) {
//     console.error("Error updating payment:", error);
//     throw error;
//   }
// };


import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

// export const updatePayment = async ({ paymentId, updatedData, previousOrderIds = [] }) => {
//   try {
//     if (!paymentId) throw new Error("Payment ID is required");

//     const newOrderIds = Array.isArray(updatedData.orderIds) ? updatedData.orderIds : [];

//     // 1️⃣ Determine which IDs were added or removed
//     const addedIds = newOrderIds.filter(id => !previousOrderIds.includes(id));
//     const removedIds = previousOrderIds.filter(id => !newOrderIds.includes(id));

//     // 2️⃣ Update payment document
//     const paymentRef = doc(db, "payments", paymentId);
//     await updateDoc(paymentRef, {
//       ...updatedData,
//       orderIds: newOrderIds,
//       amount: Number(updatedData.amount),
//       updatedAt: new Date(),
//     });

//     // 3️⃣ Update sales statuses
//     const updateSalesStatus = async (saleIds, status) => {
//       await Promise.all(
//         saleIds.map(async saleId => {
//           const saleRef = doc(db, "sales", saleId);
//           await updateDoc(saleRef, { paymentStatus: status });
//         })
//       );
//     };

//     if (addedIds.length > 0) await updateSalesStatus(addedIds, "Received");
//     if (removedIds.length > 0) await updateSalesStatus(removedIds, "Pending");

//     return { success: true };
//   } catch (error) {
//     console.error("Error updating payment:", error);
//     throw error;
//   }
// };




// export const updatePayment = async ({ paymentId, updatedData, previousOrderIds = [] }) => {
//   try {
//     if (!paymentId) throw new Error("Payment ID is required");

//     const newOrderIds = Array.isArray(updatedData.orderIds)
//       ? updatedData.orderIds.map(String)
//       : [];

//     const prevIds = previousOrderIds.map(String);

//     // 1️⃣ Determine added & removed IDs
//     const addedIds = newOrderIds.filter(id => !prevIds.includes(id));
//     const removedIds = prevIds.filter(id => !newOrderIds.includes(id));

//     console.log("Previous IDs:", prevIds);
//     console.log("New IDs:", newOrderIds);
//     console.log("Added IDs:", addedIds);
//     console.log("Removed IDs:", removedIds);

//     // 2️⃣ Update payment document
//     const paymentRef = doc(db, "payments", paymentId);
//     await updateDoc(paymentRef, {
//       ...updatedData,
//       orderIds: newOrderIds,
//       amount: Number(updatedData.amount),
//       updatedAt: new Date(),
//     });
//     console.log("Payment document updated");

//     // 3️⃣ Update sales statuses
//     const updateSalesStatus = async (saleIds, status) => {
//       console.log(`Updating ${saleIds.length} sales to "${status}"`);
//       await Promise.all(
//         saleIds.map(async saleId => {
//           const saleRef = doc(db, "sales", saleId);
//           await updateDoc(saleRef, { paymentStatus: status });
//         })
//       );
//     };

//     if (addedIds.length > 0) await updateSalesStatus(addedIds, "Received");
//     if (removedIds.length > 0) await updateSalesStatus(removedIds, "Pending");

//     console.log("Sales statuses updated successfully");

//     return { success: true };
//   } catch (error) {
//     console.error("Error updating payment:", error);
//     throw error;
//   }
// };



export const updatePayment = async ({ paymentId, updatedData, previousOrderIds = [] }) => {
  console.log(paymentId)
  console.log(updatedData)
  console.log(previousOrderIds)
  try {
    if (!paymentId) throw new Error("Payment ID is required");

    // Ensure all IDs are strings
    const newOrderIds = Array.isArray(updatedData.orderIds)
      ? updatedData.orderIds.map(String)
      : [];

    const prevIds = Array.isArray(previousOrderIds)
      ? previousOrderIds.map(String)
      : [];

    // 1️⃣ Determine added and removed IDs
    const addedIds = newOrderIds.filter(id => !prevIds.includes(id));
    const removedIds = prevIds.filter(id => !newOrderIds.includes(id));

    console.log("=== updatePayment ===");
    console.log("Payment ID:", paymentId);
    console.log("Previous order IDs:", prevIds);
    console.log("New order IDs:", newOrderIds);
    console.log("Added IDs:", addedIds);
    console.log("Removed IDs:", removedIds);
    console.log("Full updated data:", updatedData);

    // 2️⃣ Update payment document
    const paymentRef = doc(db, "payments", paymentId);
    await updateDoc(paymentRef, {
      ...updatedData,
      orderIds: newOrderIds,
      amount: Number(updatedData.amount),
      updatedAt: new Date(),
    });
    console.log("✅ Payment document updated successfully");

    // 3️⃣ Update sales statuses
    const updateSalesStatus = async (saleIds, status) => {
      console.log(`Updating ${saleIds.length} sales to "${status}"`);
      await Promise.all(
        saleIds.map(async saleId => {
          const saleRef = doc(db, "sales", saleId);
          await updateDoc(saleRef, { paymentStatus: status });
          console.log(`   Updated sale ${saleId} -> ${status}`);
        })
      );
    };

    if (addedIds.length > 0) await updateSalesStatus(addedIds, "Received");
    if (removedIds.length > 0) await updateSalesStatus(removedIds, "Pending");

    console.log("✅ All sales statuses updated successfully");
    console.log("======================");

    return { success: true };
  } catch (error) {
    console.error("❌ Error updating payment:", error);
    throw error;
  }
};

