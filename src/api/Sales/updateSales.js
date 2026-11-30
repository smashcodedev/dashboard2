import { doc, getDoc, Timestamp, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

import { calculateSalesValues } from "../../pages/sales/utils/calculateFinancials";

const DATE_FIELDS = ["deliveredAt", "returnedAt", "inProgressAt", "underAttempt"]; // extend this list

export const updateSalesRecord = async ({
  saleId,
  COSTING_CONFIG,
  ...updates
}) => {
  console.log(saleId)
  console.log(COSTING_CONFIG)
  console.log({ ...updates })
  if (!saleId) throw new Error("Sale ID is required");

  const saleRef = doc(db, "sales", saleId);
  const snap = await getDoc(saleRef);

  if (!snap.exists()) throw new Error("Sale not found");

  const existingSale = snap.data();
  console.log(existingSale)
  // Normalize numeric inputs
  const normalizedUpdates = {};
  // Object.keys(updates).forEach((key) => {
  //   if (updates[key] !== undefined && updates[key] !== "") {
  //     normalizedUpdates[key] =
  //       typeof updates[key] === "number" || !isNaN(Number(updates[key]))
  //         ? Number(updates[key])
  //         : updates[key];
  //   }
  // });

  Object.keys(updates).forEach((key) => {
    if (updates[key] !== undefined && updates[key] !== "") {
      if (DATE_FIELDS.includes(key)) {
        // Convert string or JS Date to Firestore Timestamp
        normalizedUpdates[key] = updates[key] instanceof Timestamp
          ? updates[key]
          : Timestamp.fromDate(new Date(updates[key]));
      } else if (typeof updates[key] === "number" || !isNaN(Number(updates[key]))) {
        normalizedUpdates[key] = Number(updates[key]);
      } else {
        normalizedUpdates[key] = updates[key];
      }
    }
  });


  DATE_FIELDS.forEach(field => {
    if (!normalizedUpdates[field] && existingSale[field]) {
      normalizedUpdates[field] = existingSale[field];
    }
  });

  // Merge existing sale data with updates
  const mergedSale = {
    ...existingSale,
    ...normalizedUpdates,
  };

  console.log(normalizedUpdates)
  console.log(mergedSale)

  // Recalculate all derived fields
  const calculated = calculateSalesValues({
    quantity: mergedSale.quantity,
    salesPrice: mergedSale.salesPrice,
    productType: mergedSale.productType,
    platform: mergedSale.platform,
    date: mergedSale.date,
    handleFee: mergedSale.handleFee || 0,
    freeShipping: mergedSale.freeShipping || 0,
    paymentFee: mergedSale.paymentFee || 0,
    tax: mergedSale.tax,
    additionalCostUsed: mergedSale.additionalCostUsed || 0,
    additionalCost: mergedSale.additionalCost || 0,
    COSTING_CONFIG,
  });

  console.log(calculated)
  console.log("yes")

  console.log({
    ...normalizedUpdates,
    ...calculated,
  });
  // Persist both updated inputs + calculated outputs
  await updateDoc(saleRef, {
    ...normalizedUpdates,
    ...calculated,
  });

  return {
    id: saleId,
    ...normalizedUpdates,
    ...calculated,
  };
};
