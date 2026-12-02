import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../../firebase/firebase";

/** The newest Stock History lines first. Capped (default 1,000) so one visit never reads the whole history. */
export const fetchStockMovements = async (max = 1000) => {
  const snap = await getDocs(query(collection(db, "stockMovements"), orderBy("createdAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
};
