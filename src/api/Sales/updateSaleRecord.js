// api/Sales/updateSaleSimple.js
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updateSaleSimple = async ({ saleId, ...updates }) => {
  if (!saleId) throw new Error("Sale ID is required");

  const saleRef = doc(db, "sales", saleId);

  // Remove undefined fields
  const validUpdates = {};
  Object.keys(updates).forEach((key) => {
    if (updates[key] !== undefined) validUpdates[key] = updates[key];
  });

  await updateDoc(saleRef, validUpdates);

  return { id: saleId, ...validUpdates };
};
