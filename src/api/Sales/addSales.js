import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const addSalesRecord = async (salesData) => {
  console.log(salesData)
  try {
    const salesRef = collection(db, "sales");

    const numericFields = [
      "quantity",
      "salesPrice",
      "totalAmount",
      "productCost",
      "designCost",
      "darazCommission",
      "handleFee",
      "freeShipping",
      "paymentFee",
      "tax",
      "additionalCost",
      "paymentToReceive",
      "netProfit"
    ];

    const preparedData = {
      ...salesData,
      ...numericFields.reduce((acc, key) => {
        if (salesData[key] !== undefined && salesData[key] !== "") {
          acc[key] = Number(salesData[key]);
        } else {
          acc[key] = 0;
        }
        return acc;
      }, {}),
      createdAt: serverTimestamp(),
    };

    console.log(preparedData)
    const docRef = await addDoc(salesRef, preparedData);

    return { id: docRef.id, ...preparedData };
  } catch (error) {
    console.error("Error adding sales record:", error);
    throw error;
  }
};
