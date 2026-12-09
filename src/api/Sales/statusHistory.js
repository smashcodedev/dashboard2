import { collection, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

export const STATUS_HISTORY_COLLECTION = "orderStatusHistory";

/**
 * One add-only log row for an order status change, or null when the status did not change.
 * Save it in the SAME batch as the sale update, so both are saved or neither.
 */
export function buildStatusHistoryRow({ saleId, sale, newStatus, updatedBy }) {
  const previousStatus = sale?.orderStatus ?? "";
  if (!newStatus || newStatus === previousStatus) return null;
  const u = auth?.currentUser;
  return {
    saleId,
    orderId: sale?.orderId ?? "",
    trackingId: sale?.trackingId ?? "",
    previousStatus,
    newStatus,
    updatedBy: updatedBy || u?.email || u?.uid || "unknown",
    changedAt: serverTimestamp(),
  };
}

/** The newest status changes first. */
export async function fetchStatusHistory(max = 1000) {
  const q = query(collection(db, STATUS_HISTORY_COLLECTION), orderBy("changedAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
