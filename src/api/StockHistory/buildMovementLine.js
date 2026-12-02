import { serverTimestamp } from "firebase/firestore";
import { MANUAL_TYPES } from "../../utils/stockModel";

export const MOVEMENT_TYPES = ["opening", "purchase", "sale", "return", ...MANUAL_TYPES];

/**
 * One Stock History line. Lines are only ever ADDED (the database rules refuse any change or delete).
 * user: { uid, email }. before/after are the stock numbers the app saw at that moment; after must equal before + qtyChange.
 * A manual change (adjustment, damage, count, correction, cancel, write-off, edit/delete of a purchase or sale) needs a reason.
 */
export function buildMovementLine({ user, type, product, qtyChange, before, after, reason = "", refType = "", refId = "", orderId = "" }) {
  if (!user?.uid) throw new Error("You must be signed in.");
  if (!MOVEMENT_TYPES.includes(type)) throw new Error(`Unknown type "${type}".`);
  if (!String(product || "").trim()) throw new Error("Choose a product.");
  const change = Number(qtyChange);
  if (!Number.isFinite(change) || change === 0 || !Number.isInteger(change)) throw new Error("The quantity must be a whole number, not 0.");
  const b = Number(before), a = after === undefined ? b + change : Number(after);
  if (!Number.isFinite(b) || a !== b + change) throw new Error("Before + change must equal after.");
  const why = String(reason || "").trim();
  if (MANUAL_TYPES.includes(type) && why.length < 3) throw new Error("A reason is required (at least 3 letters).");

  return {
    userId: user.uid,
    userEmail: user.email || "",
    createdAt: serverTimestamp(),
    type,
    product: String(product).trim(),
    qtyChange: change,
    before: b,
    after: a,
    reason: why,
    refType, refId: String(refId || ""), orderId: String(orderId || ""),
  };
}
