import { Timestamp } from "firebase/firestore";
import { calculateSalesValues } from "../../pages/sales/utils/calculateFinancials";
import { toMillis } from "../../utils/pkTime";

// Fields that are saved as real dates.
export const DATE_FIELDS = ["date", "deliveredAt", "returnedAt", "inProgressAt", "underAttempt", "repairedAt"];

// Fields that change the sale's money (cost, payment to receive, profit). Editing any other field
// (name, phone, city, notes, images, tracking id, status ...) must never recalculate the cost.
export const MONEY_FIELDS = [
  "quantity", "salesPrice", "productType", "platform", "date",
  "handleFee", "freeShipping", "paymentFee", "tax", "additionalCost", "additionalCostUsed",
];
// For these two the cost has to change with the edit, so "keep the old cost" is not possible.
export const CANNOT_KEEP_COST_FIELDS = ["quantity", "productType"];
export const isMoneyField = (name) => MONEY_FIELDS.includes(name);

// Fields that are numbers. Everything else (phone, order id, tracking id, names ...) is saved exactly as typed.
const NUMERIC_FIELDS = [
  "quantity", "salesPrice", "handleFee", "freeShipping", "paymentFee", "tax", "additionalCost", "additionalCostUsed",
  "adCost", "damageCost", "designCost", "productCost", "darazCommission", "paymentToReceive", "netProfit", "totalAmount",
  "labourCost", "packingCost", "advance",
];

const toTimestamp = (v) => {
  if (v instanceof Timestamp) return v;
  const t = toMillis(v);
  if (t === null) throw new Error("Invalid date");
  return Timestamp.fromMillis(t);
};

/** Turn the typed updates into what is saved: real dates for date fields, numbers for money fields, everything else untouched. */
export function normalizeUpdates(updates, existingSale = {}) {
  const out = {};
  Object.keys(updates).forEach((key) => {
    const v = updates[key];
    if (v === undefined || v === "") return;
    if (DATE_FIELDS.includes(key)) out[key] = toTimestamp(v);
    else if (NUMERIC_FIELDS.includes(key)) out[key] = Number(v);
    else out[key] = v;
  });
  // keep the sale's status dates as they are
  ["deliveredAt", "returnedAt", "inProgressAt", "underAttempt"].forEach((field) => {
    if (!out[field] && existingSale[field]) out[field] = existingSale[field];
  });
  return out;
}

/**
 * Work out what saving an edit would store.
 * keepCost=true: the money that depends on the new value is recalculated (price, fees, commission, profit)
 * but product cost, design cost, labour and packing stay exactly as they were saved.
 */
export function buildSaleUpdate(existingSale, updates, COSTING_CONFIG, { keepCost = false } = {}) {
  const normalizedUpdates = normalizeUpdates(updates, existingSale);
  const merged = { ...existingSale, ...normalizedUpdates };

  const calculated = calculateSalesValues({
    quantity: merged.quantity,
    salesPrice: merged.salesPrice,
    productType: merged.productType,
    platform: merged.platform,
    date: merged.date,
    handleFee: merged.handleFee || 0,
    freeShipping: merged.freeShipping || 0,
    paymentFee: merged.paymentFee || 0,
    tax: merged.tax,
    additionalCostUsed: merged.additionalCostUsed || 0,
    additionalCost: merged.additionalCost || 0,
    advance: merged.advance || 0,
    COSTING_CONFIG,
  });

  if (keepCost) {
    ["productCost", "designCost", "labourCost", "packingCost"].forEach((k) => {
      const old = Number(existingSale[k]) || 0;
      const fresh = Number(calculated[k]) || 0;
      calculated.netProfit = Number(calculated.netProfit) + (fresh - old); // profit minus the old cost instead of the new one
      calculated[k] = old;
    });
  }
  return { normalizedUpdates, calculated };
}

const pick = (o) => ({
  productCost: Number(o.productCost) || 0,
  designCost: Number(o.designCost) || 0,
  paymentToReceive: Number(o.paymentToReceive) || 0,
  netProfit: Number(o.netProfit) || 0,
});

/** Before / after numbers for the popup shown when a money field of an old sale is edited. */
export function previewSaleChange(existingSale, updates, COSTING_CONFIG) {
  const keep = buildSaleUpdate(existingSale, updates, COSTING_CONFIG, { keepCost: true }).calculated;
  const recalc = buildSaleUpdate(existingSale, updates, COSTING_CONFIG, { keepCost: false }).calculated;
  const fieldNames = Object.keys(updates);
  return {
    now: pick(existingSale),
    keep: pick(keep),
    recalc: pick(recalc),
    canKeepCost: !fieldNames.some((f) => CANNOT_KEEP_COST_FIELDS.includes(f)),
  };
}

export const previewDiffers = (p) =>
  ["productCost", "designCost", "paymentToReceive", "netProfit"].some(
    (k) => Math.abs(p.now[k] - p.recalc[k]) > 0.005 || Math.abs(p.now[k] - p.keep[k]) > 0.005
  );
