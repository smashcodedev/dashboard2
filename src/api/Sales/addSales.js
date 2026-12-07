import { collection, doc, addDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

/** Thrown when the same sale is saved twice (double click, retry, the website sending an order twice). */
export class DuplicateSaleError extends Error {
  constructor(message) {
    super(message);
    this.name = "DuplicateSaleError";
    this.code = "duplicate-sale";
  }
}

const NUMERIC_FIELDS = [
  "quantity", "salesPrice", "totalAmount", "productCost", "designCost", "darazCommission", "handleFee",
  "freeShipping", "paymentFee", "tax", "additionalCost", "paymentToReceive", "netProfit", "advance",
];

const slug = (s) => String(s ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);

/**
 * A fixed id for sales that can be saved twice by mistake. Saving the same sale again hits the same id and is refused
 * (checked inside the database, so two clicks at the same moment still make only one sale).
 * - a website order line: web-<website order id>-<line number>
 * - a dashboard sale: same order id + product + quantity + price
 * Returns null when there is nothing to build an id from (the sale then gets a normal random id, as before).
 */
export const duplicateSaleId = (s) => {
  if (s.websiteOrderid && s.websiteLine) return `web-${s.websiteOrderid}-${s.websiteLine}`;
  if (s.orderId && s.productType) return `ord-${slug(s.orderId)}-${slug(s.productType)}-${Number(s.quantity) || 0}-${Number(s.salesPrice) || 0}`;
  return null;
};

export const prepareSale = (salesData) => ({
  ...salesData,
  ...NUMERIC_FIELDS.reduce((acc, key) => {
    acc[key] = salesData[key] !== undefined && salesData[key] !== "" ? Number(salesData[key]) : 0;
    return acc;
  }, {}),
  createdAt: serverTimestamp(),
});

export const addSalesRecord = async (salesData) => {
  const prepared = prepareSale(salesData);
  const id = duplicateSaleId(salesData);
  try {
    if (!id) {
      const docRef = await addDoc(collection(db, "sales"), prepared);
      return { id: docRef.id, ...prepared };
    }
    const ref = doc(db, "sales", id);
    await runTransaction(db, async (tx) => {
      if ((await tx.get(ref)).exists()) {
        throw new DuplicateSaleError(
          salesData.websiteOrderid
            ? "This website order was already added to sales."
            : "This sale already exists (same order id, product, quantity and price). Open it from the Sales list to change it."
        );
      }
      tx.set(ref, prepared);
    });
    return { id, ...prepared };
  } catch (error) {
    if (!(error instanceof DuplicateSaleError)) console.error("Error adding sales record:", error);
    throw error;
  }
};
