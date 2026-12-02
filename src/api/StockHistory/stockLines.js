import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "../../firebase/firebase";
import { buildMovementLine } from "./buildMovementLine";
import { computeStock, normalizeName, movementsForSaleChange, IN_PRODUCTION_STATUSES, DISPATCH_STATUSES } from "../../utils/stockModel";

const me = () => {
  const u = auth?.currentUser;
  return u ? { uid: u.uid, email: u.email } : null;
};

/** Stock now per product key, read fresh from the database. */
export async function readStockNow() {
  const [inv, sales] = await Promise.all([getDocs(collection(db, "inventory")), getDocs(collection(db, "sales"))]);
  return computeStock(inv.docs.map((d) => d.data()), sales.docs.map((d) => d.data()));
}

/** Turn plain { product, qtyChange, type } into saved-ready lines (before/after per product, several changes to one product chain). */
export function linesFromChanges(changes, stock, { reason = "", refType = "", refId = "", orderId = "" } = {}) {
  const user = me();
  const running = {};
  return changes.filter((c) => c.qtyChange).map((c) => {
    const k = normalizeName(c.product);
    const before = running[k] ?? stock[k]?.available ?? 0;
    running[k] = before + c.qtyChange;
    return buildMovementLine({ user, type: c.type, product: c.product, qtyChange: c.qtyChange, before, reason: c.reason || reason, refType, refId, orderId });
  });
}

/** Lines for a sale going from oldSale to newSale (null = new / deleted). Empty when nothing leaves or enters stock. */
export async function saleChangeLines(oldSale, newSale, { saleId, reason = "" } = {}) {
  const changes = movementsForSaleChange(oldSale, newSale);
  // Deleting (cancelling) an order that was already printed: the printed mug is gone, so it is written off
  const qty = parseInt(oldSale?.quantity, 10) || 0;
  if (!newSale && qty && IN_PRODUCTION_STATUSES.includes(oldSale?.orderStatus)) changes.push({ product: oldSale.productType, qtyChange: -qty, type: "write-off" });
  if (changes.length === 0) return [];
  const stock = await readStockNow();
  return linesFromChanges(changes, stock, { reason, refType: "sale", refId: saleId, orderId: (newSale || oldSale)?.orderId || "" });
}

const isStockItem = (name) => normalizeName(name) && normalizeName(name) !== "design cost";

/** Lines for a purchase going from oldP to newP (null = new / deleted). type: purchase | purchase-edit | purchase-delete. */
export async function purchaseChangeLines(oldP, newP, { id = "", reason = "" } = {}) {
  const type = !oldP ? "purchase" : !newP ? "purchase-delete" : "purchase-edit";
  const changes = [];
  if (oldP && isStockItem(oldP.itemName)) changes.push({ product: oldP.itemName, qtyChange: -Number(oldP.unitsPurchased || 0), type });
  if (newP && isStockItem(newP.itemName)) changes.push({ product: newP.itemName, qtyChange: Number(newP.unitsPurchased || 0), type });
  // same product twice (edit): merge into one net line
  const merged = {};
  changes.forEach((c) => { const k = normalizeName(c.product); merged[k] ??= { ...c, qtyChange: 0 }; merged[k].qtyChange += c.qtyChange; });
  const list = Object.values(merged).filter((c) => c.qtyChange);
  if (list.length === 0) return [];
  const stock = await readStockNow();
  return linesFromChanges(list, stock, { reason, refType: "purchase", refId: id });
}

/**
 * Warn before selling more than we have. Returns { title, message } for a popup, or null when it is fine.
 * kind "new": a new order that will be promised (compares with FREE stock).
 * kind "send": an order moving to In-Progress (compares with what is left after sending).
 */
export async function oversellMessage({ product, qty, kind = "new", stock }) {
  const n = parseInt(qty, 10) || 0;
  const key = normalizeName(product);
  if (!key || !n) return null;
  const st = stock || (await readStockNow());
  const r = st[key] || { shelf: 0, promised: 0, free: 0, available: 0, inProduction: 0 };
  if (kind === "send") {
    return r.available - n < 0
      ? { title: "Not enough stock", message: `You are sending ${n} ${product} but only ${Math.max(r.available, 0)} are in stock.` }
      : null;
  }
  if (n <= r.free) return null;
  return {
    title: "Not enough stock",
    message: `You are selling ${n} ${product}. You have ${r.shelf} in stock${r.promised ? `, and ${r.promised} of them are already reserved by other orders` : ""}, so only ${Math.max(r.free, 0)} can still be sold.`,
  };
}

export { DISPATCH_STATUSES };
