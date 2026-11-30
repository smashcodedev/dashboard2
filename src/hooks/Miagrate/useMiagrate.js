// import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
// import { db } from "../../firebase/firebase";

// const DELIVERED = ["Delivered", "Reattempt-Delivered"];
// const RETURNS = ["Return", "Reattempt Returned", "Declined", "broken"];
// const INPROGRESS = ["In-Progress", "Reattempt-In-Progress"];
// const underAttemptStatuses = [
//     "order-confirm",
//     "design-done",
//     "Pasting",
//     "Packed",
//     "Pasted",
//     "Printed",
// ];


// export async function migrateOldSales() {
//     const salesRef = collection(db, "sales");
//     const snapshot = await getDocs(salesRef);

//     for (const docSnap of snapshot.docs) {
//         const data = docSnap.data();
//         const updates = {};

//         // Skip if already migrated
//         const alreadyMigrated = data.deliveredAt || data.returnedAt || data.inProgressAt || data.underAttempt;

//         console.log(alreadyMigrated)
//         console.log(data)
//         if (alreadyMigrated) continue;



//         const baseDate = data.date;
//         if (!baseDate) continue;

//         // createdAt
//         updates.createdAt = baseDate;

//         // delivered
//         if (DELIVERED.includes(data.orderStatus)) {
//             updates.deliveredAt = baseDate;
//         }

//         // returned
//         if (RETURNS.includes(data.orderStatus)) {
//             updates.returnedAt = baseDate;
//         }

//         // in progress
//         if (INPROGRESS.includes(data.orderStatus)) {
//             updates.inProgressAt = baseDate;
//         }

//         if (underAttemptStatuses.includes(data.orderStatus)) {
//             updates.underAttempt = baseDate;
//         }

//         // status history
//         updates.statusHistory = [
//             {
//                 status: data.orderStatus || "order-confirm",
//                 date: baseDate,
//             },
//         ];

//         try {
//             console.log("jncffjc")
//             await updateDoc(doc(db, "sales", docSnap.id), updates);
//             console.log("Updated:", docSnap.id);
//         } catch (err) {
//             console.error("Failed to update:", docSnap.id, err);
//         }
//     }

//     console.log("Frontend migration finished ✅");
// }

// // Run it
// // migrateOldSales();



import {
  collection,
  getDocs,
  writeBatch,
  doc
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

export async function migrateOldSales(onProgress) {
  const salesRef = collection(db, "sales");
  const snapshot = await getDocs(salesRef);

  const total = snapshot.size;
  let processed = 0;

  let batch = writeBatch(db);
  let batchCount = 0;

  const start = Date.now();

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const updates = {};

    const alreadyMigrated =
      data.deliveredAt ||
      data.returnedAt ||
      data.inProgressAt ||
      data.underAttempt;

    if (alreadyMigrated) continue;

    const baseDate = data.date;
    if (!baseDate) continue;

    updates.createdAt = baseDate;

    if (["Delivered", "Reattempt-Delivered"].includes(data.orderStatus)) {
      updates.deliveredAt = baseDate;
    }

    if (["Return", "Reattempt Returned", "Declined", "broken"].includes(data.orderStatus)) {
      updates.returnedAt = baseDate;
    }

    if (["In-Progress", "Reattempt-In-Progress"].includes(data.orderStatus)) {
      updates.inProgressAt = baseDate;
    }

    if (
      ["order-confirm","design-done","Pasting","Packed","Pasted","Printed"].includes(data.orderStatus)
    ) {
      updates.underAttempt = baseDate;
    }

    updates.statusHistory = [
      {
        status: data.orderStatus || "order-confirm",
        date: baseDate
      }
    ];

    batch.update(doc(db, "sales", docSnap.id), updates);

    batchCount++;
    processed++;

    // commit every 500
    if (batchCount === 500) {
      await batch.commit();
      batch = writeBatch(db);
      batchCount = 0;
    }

    // progress callback
    if (onProgress) {
      const elapsed = (Date.now() - start) / 1000;
      const rate = processed / elapsed;
      const remaining = (total - processed) / rate;

      onProgress({
        processed,
        total,
        remaining: remaining.toFixed(1)
      });
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  return true;
}