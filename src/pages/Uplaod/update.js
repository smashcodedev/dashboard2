import { collection, query, where, getDocs, writeBatch } from "firebase/firestore";
import { db } from "../../firebase/firebase";

export const updatePlatform = async () => {
  const q = query(
    collection(db, "sales"),
    where("platform", "==", "website")
  );

  const snapshot = await getDocs(q);
  const batch = writeBatch(db);

  snapshot.forEach((doc) => {
    batch.update(doc.ref, { platform: "whatsapp" });
  });

  await batch.commit();
  console.log("Updated:", snapshot.size);
};