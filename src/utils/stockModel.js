// One place for the stock rules (the same rules the Inventory page uses today), so the Stock History and the stock boxes agree.
//   available = purchased - sent + returned-and-reusable
// What leaves stock and when: a sale counts as SENT from the status In-Progress onward.

export const normalizeName = (name = "") => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export const DISPATCH_STATUSES = [
  "In-Progress", "Return", "Delivered", "Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned", "Declined", "broken",
];
export const REATTEMPT_STATUSES = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];
// A Fine Thermocol sheet goes back to stock for these statuses (mugs and flyers never do).
export const THERMOCOL_RETURN_STATUSES = ["Return", "Reattempt Returned", "Declined", "broken"]; // Decision 2: a Fine Declined/broken parcel is the same as a Return
// Printed onward but not sent yet: the blank mug is already used up ("in production"). Before Printed the order only promises a mug.
export const IN_PRODUCTION_STATUSES = ["Printed", "Pasted", "Packed"];
export const PROMISED_STATUSES = ["order-confirm", "design-done"];
// Rows that are rates, not stock items
export const NOT_STOCK = ["design cost", "daraz commission"];

export const THERMOCOL = "Thermocol Sheet";
export const SINGLE_FLYER = "Single Flyer";
export const DOUBLE_FLYER = "Double Flyer";

const qtyOf = (sale) => parseInt(sale?.quantity, 10) || 0;
const hasDamage = (sale) => sale?.damageCost !== null && sale?.damageCost !== undefined && Number(sale.damageCost) > 0;

/**
 * What ONE sale does to stock right now, as { key: { name, change } } (change is negative when stock goes down).
 * A sale that has not been sent yet (Order Confirmed ... Packed) does nothing.
 */
export function saleEffect(sale) {
  const out = {};
  if (!sale) return out;
  const qty = qtyOf(sale);
  if (!qty) return out;
  const status = sale.orderStatus || "";
  const reattempt = REATTEMPT_STATUSES.includes(status);
  const add = (name, change) => {
    if (!name || !change) return;
    const key = normalizeName(name);
    out[key] ??= { name, change: 0 };
    out[key].change += change;
  };

  if (DISPATCH_STATUSES.includes(status)) {
    add(THERMOCOL, -(reattempt ? qty * 2 : qty)); // Thermocol: one sheet per mug (two on a reattempt)
    add(qty <= 2 ? SINGLE_FLYER : DOUBLE_FLYER, -(reattempt ? 2 : 1)); // flyers: one per order (two on a reattempt)
    add(sale.productType, -qty); // the product itself
    if (reattempt && hasDamage(sale)) add(sale.productType, -qty); // reattempt with damage: the first mug was ruined, a second one is sent
  }
  if (THERMOCOL_RETURN_STATUSES.includes(status) && sale.productCondition === "Fine") add(THERMOCOL, qty); // reusable Thermocol comes back
  return out;
}

/**
 * Stock per product from all purchases and sales: { key: { name, purchased, sold, returned, damaged, available } }.
 * Design cost rows are rates, not stock, and are ignored.
 */
export function computeStock(purchases = [], sales = []) {
  const map = {};
  const row = (name) => (map[normalizeName(name)] ??= { name, purchased: 0, sold: 0, returned: 0, damaged: 0, inProduction: 0, promised: 0, available: 0, shelf: 0, free: 0 });

  purchases.forEach((p) => {
    const key = normalizeName(p.itemName);
    if (!key || NOT_STOCK.includes(key)) return;
    row(p.itemName).purchased += Number(p.unitsPurchased || 0);
  });

  sales.forEach((sale) => {
    const qty = qtyOf(sale);
    if (!qty) return;
    const status = sale.orderStatus || "";
    const reattempt = REATTEMPT_STATUSES.includes(status);
    if (DISPATCH_STATUSES.includes(status)) {
      row(THERMOCOL).sold += reattempt ? qty * 2 : qty;
      row(qty <= 2 ? SINGLE_FLYER : DOUBLE_FLYER).sold += reattempt ? 2 : 1;
      row(sale.productType).sold += qty;
      if (reattempt && hasDamage(sale)) { row(sale.productType).sold += qty; row(sale.productType).damaged += qty; }
    }
    if (THERMOCOL_RETURN_STATUSES.includes(status) && sale.productCondition === "Fine") row(THERMOCOL).returned += qty;
    if (IN_PRODUCTION_STATUSES.includes(status) && normalizeName(sale.productType)) row(sale.productType).inProduction += qty;
    if (PROMISED_STATUSES.includes(status) && normalizeName(sale.productType)) row(sale.productType).promised += qty;
  });

  Object.values(map).forEach((r) => { r.available = r.purchased - r.sold + r.returned; // what the Stock History tracks (sent orders only)
    r.shelf = r.available - r.inProduction; // blank units on the shelf: printed mugs are already used up
    r.free = r.shelf - r.promised; // blank units not promised to a confirmed order
  });
  return map;
}

/**
 * The stock lines a change to a sale produces: difference between what the sale did before and what it does after.
 * oldSale = null means the sale is new; newSale = null means the sale was deleted.
 * Returns [{ product, qtyChange, type }]. "type" is sale | return | sale-edit | sale-delete.
 */
export function movementsForSaleChange(oldSale, newSale) {
  const before = saleEffect(oldSale), after = saleEffect(newSale);
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const lines = [];
  keys.forEach((key) => {
    const change = (after[key]?.change || 0) - (before[key]?.change || 0);
    if (!change) return;
    lines.push({ product: after[key]?.name || before[key]?.name, qtyChange: change });
  });

  let type = "sale";
  if (!newSale) type = "sale-delete";
  else if (oldSale && (qtyOf(oldSale) !== qtyOf(newSale) || normalizeName(oldSale.productType) !== normalizeName(newSale.productType))) type = "sale-edit";
  else if (["Return", "Reattempt Returned", "Declined", "broken"].includes(newSale?.orderStatus)) type = "return";
  return lines.map((l) => ({ ...l, type }));
}

/** Manual change types: they always need a reason. */
export const MANUAL_TYPES = ["adjustment", "damage", "count", "correction", "cancel", "write-off", "purchase-edit", "purchase-delete", "sale-edit", "sale-delete"];
