// import { doc, deleteDoc } from "firebase/firestore";
// import { db } from "../../firebase/firebase";

// export const deleteThings = async (saleId) => {
//   try {
//     if (!saleId) throw new Error("Sale ID is required");

//     const saleRef = doc(db, "things", saleId);
//     await deleteDoc(saleRef);

//     return saleId; 
//   } catch (error) {
//     console.error("Error deleting sale:", error);
//     throw error;
//   }
// };




import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const deleteThings = async (id) => {
  try {
    if (!id) throw new Error("Item ID is required");

    // FIX: this was pointed at the "sales" collection, but inventory
    // items live in "things" (same collection used by addThing/updateThing).
    // deleteDoc() does NOT throw if the doc doesn't exist, so it was
    // silently "succeeding" on a non-existent "sales" doc while the real
    // "things" doc was never touched.
    const itemRef = doc(db, "things", id);
    await deleteDoc(itemRef);

    return id;
  } catch (error) {
    console.error("Error deleting item:", error);
    throw error;
  }
};