import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "../../firebase/firebase";
import { buildMovementLine } from "./buildMovementLine";
import { computeStock, normalizeName, movementsForSaleChange } from "../../utils/stockModel";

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
