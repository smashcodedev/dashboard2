import { collection, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

/** Name of the Firestore collection that keeps one row for every order status change. Rows are only ever added. */
export const STATUS_HISTORY_COLLECTION = "orderStatusHistory";

/**
 * One history row for a status change: order id, previous status, new status, who changed it, and when.
 * Returns null when the status did not really change (nothing to record).
 */
export function buildStatusHistoryRow({ saleId, sale, newStatus, updatedBy }) {
  const previous = sale?.orderStatus ?? "";
  if (newStatus === undefined || newStatus === previous) return null;
  const who = updatedBy ?? auth.currentUser?.email ?? auth.currentUser?.uid ?? "unknown";
  return {
    saleId,
    orderId: sale?.orderId ?? "",
    trackingId: sale?.trackingId ?? "",
    previousStatus: previous,
    newStatus,
    updatedBy: who,
    changedAt: serverTimestamp(), // exact date and time, set by the database
  };
}

/** The newest history rows first. Capped so one visit never reads everything. */
export const fetchStatusHistory = async (max = 1000) => {
  const snap = await getDocs(query(collection(db, STATUS_HISTORY_COLLECTION), orderBy("changedAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
};
