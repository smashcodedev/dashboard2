import { Timestamp } from "firebase/firestore";
import { fetchSales } from "../../api/Sales/getSales";
import { tracedBulk } from "../../api/trace/tracedWrite";

const toStored = (field, v) => (v instanceof Date ? Timestamp.fromDate(v) : v);

/** One group per batch, each all-or-nothing with one trace line. */
const save = async (updates, batchSize, label) => {
  const byId = new Map((await fetchSales()).map((s) => [s.id, s]));
  for (let i = 0; i < updates.length; i += batchSize) {
    // eslint-disable-next-line no-await-in-loop
    await tracedBulk({
      tab: "Repair",
      subTab: "Data fix",
      action: "edit",
      collection: "sales",
      items: updates.slice(i, i + batchSize).map((u) => ({ id: u.id, before: byId.get(u.id), data: u.data })),
      label: (n) => `${label} ${n} ${n === 1 ? "sale" : "sales"}`,
    });
  }
};

/** Writes the approved changes in small batches. Returns { written, restore } where restore holds each changed field's old value. */
export async function applyFixes(changes, { batchSize = 400 } = {}) {
  const restore = changes.map((c) => ({ id: c.id, orderId: c.orderId, old: c.old }));
  await save(
    changes.map((c) => ({ id: c.id, data: Object.fromEntries(Object.entries(c.changes).map(([f, v]) => [f, toStored(f, v)])) })),
    batchSize,
    "Data fix: corrected"
  );
  return { written: changes.length, restore };
}

/** Puts the old values back from a restore list (number dates go back as numbers). */
export async function restoreFixes(restore, { batchSize = 400 } = {}) {
  await save(restore.map((r) => ({ id: r.id, data: r.old })), batchSize, "Data fix undone:");
  return restore.length;
}
