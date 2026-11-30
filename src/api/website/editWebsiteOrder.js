import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updateWebsiteOrder = async ({ id, active }) => {
  if (!id) throw new Error("Missing order id");

  const orderRef = doc(db, "ordersFromWebsite", id);

  await updateDoc(orderRef, {
    active: active,
    updatedAt: new Date(),
  });

  return true;
};
