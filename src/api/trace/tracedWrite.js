// Every change to business data goes through here: the change and its trace line
// are saved together or not at all. firestore.rules refuses a change without a line.
import { serverTimestamp } from "firebase/firestore";
import { queryClient } from "../../queryClient";
import { changedFields, keywordsOf, labelOf, resolved } from "./describe";
import { measureEffect } from "./effects";
import { currentUser, newId, transact } from "./store";

const BULK_LIMIT = 450; // writes per save; Firestore allows 500
const LISTS = ["sales", "payments", "marketing", "damag", "inventory", "things"];

const loadedLists = () => Object.fromEntries(LISTS.map((k) => [k, queryClient.getQueryData([k])]));

const effectOf = (records, notes) => {
  try {
    return measureEffect(records, loadedLists(), notes);
  } catch {
    return { items: [], notes: [], notMeasured: ["Everything"] }; // never block a save
  }
};

const traceLine = ({ tab, subTab = null, action, collection, recordId, label, changes = [], ids = [], effect, ...more }) => ({
  at: serverTimestamp(),
  ...currentUser(),
  tab,
  subTab,
  action,
  collection,
  recordId,
  label: label.slice(0, 500),
  changes,
  effect,
  keywords: keywordsOf(label, recordId, ...ids),
  ...more,
});

/**
 * The fixed id of a delete line. It includes the record's last line, so a record that is deleted,
 * added again under the same id (sales have fixed ids) and deleted again gets a new line.
 */
export const deleteLineId = (collection, id, before) =>
  `del_${collection}_${id}${before?.lastTraceId ? `_${before.lastTraceId}` : ""}`;

/**
 * One add, edit or delete.
 * - data: the fields to save, or a function of the current record
 * - fixedId: add under this id; refused (with duplicate()) when it already exists
 * - linked: (before, after) => [{ collection, id, data }] other records saved with it
 *   (missing ones are skipped)
 * - extra: (before) => [{ collection, id?, data }] new documents saved with it
 * - notes: (before, after, linkedCount) => plain sentences for the "Effect"
 * - label: (before, after) => text, when the standard label is not enough
 * - guard: { collection, id } a record that must not change while this is saved
 * Returns { id, before, data }.
 */
export async function tracedWrite({ tab, subTab, action, collection, id, fixedId, duplicate, data, linked, extra, notes, label, guard }) {
  const recordId = action === "add" ? fixedId || newId(collection) : id;
  const freshId = action === "delete" ? null : newId("trace");
  let result;

  await transact(async (tx) => {
    if (guard) await tx.get(guard.collection, guard.id);
    const found = action === "add" && !fixedId ? null : await tx.get(collection, recordId);
    if (action === "add" && found) throw duplicate ? duplicate() : new Error("This record already exists.");
    if (action !== "add" && !found) throw new Error("This record no longer exists.");
    const before = action === "add" ? null : found;
    const traceId = freshId || deleteLineId(collection, recordId, before);

    const patch = action === "delete" ? null : typeof data === "function" ? data(before) : data;
    const after = patch && { ...before, ...resolved(patch) };

    const wanted = linked ? linked(before, after) : [];
    const current = await Promise.all(wanted.map((l) => tx.get(l.collection, l.id)));
    const others = wanted.map((l, i) => ({ ...l, before: current[i] })).filter((l) => l.before);

    if (action === "add") tx.set(collection, recordId, { ...patch, lastTraceId: traceId });
    if (action === "edit") tx.update(collection, recordId, { ...patch, lastTraceId: traceId });
    if (action === "delete") tx.delete(collection, recordId);
    others.forEach((l) => tx.update(l.collection, l.id, { ...l.data, lastTraceId: traceId }));
    (extra ? extra(before) : []).forEach((e) =>
      tx.set(e.collection, e.id || newId(e.collection), { ...e.data, lastTraceId: traceId })
    );

    const shown = after || before;
    tx.set("trace", traceId, traceLine({
      tab, subTab, action, collection, recordId,
      label: label ? label(before, after) : labelOf(collection, shown, recordId),
      ids: [shown.orderId, shown.trackingId, shown.adId],
      changes: action === "edit" ? changedFields(before, after) : changedFields(before, after).slice(0, 60),
      effect: effectOf(
        [
          { collection, id: recordId, before, after },
          ...others.map((l) => ({ collection: l.collection, id: l.id, before: l.before, after: { ...l.before, ...l.data } })),
        ],
        notes ? notes(before, after, others.length) : []
      ),
    }));
    result = { id: recordId, before, data: patch };
  });

  return result;
}

/** Splits items into groups of at most BULK_LIMIT writes (a record plus its extra documents). */
const groupsOf = (items) => {
  const groups = [];
  let size = BULK_LIMIT;
  items.forEach((x) => {
    const writes = 1 + (x.extra?.length || 0);
    if (size + writes > BULK_LIMIT) {
      groups.push([]);
      size = 0;
    }
    groups[groups.length - 1].push(x);
    size += writes;
  });
  return groups;
};

/**
 * Many records of one collection at once. Saved in groups of up to 450 writes; each
 * group is all-or-nothing and has one line.
 * - items: [{ id, before, data, extra }] (add: data, and id only when it is a fixed one)
 * - mustBeNew: add with fixed ids; refused (with duplicate()) when one already exists
 * - label: (count) => text
 */
export async function tracedBulk({ tab, subTab, action, collection, items, label, notes, mustBeNew, duplicate, onProgress }) {
  let done = 0;
  for (const part of groupsOf(items)) {
    const group = part.map((x) => ({ ...x, id: x.id || newId(collection) }));
    const traceId = newId("trace");
    const records = group.map((x) => ({
      collection, id: x.id, before: x.before || null, after: { ...x.before, ...resolved(x.data) },
    }));

    // eslint-disable-next-line no-await-in-loop
    await transact(async (tx) => {
      if (mustBeNew) {
        const found = await Promise.all(group.map((x) => tx.get(collection, x.id)));
        if (found.some(Boolean)) throw duplicate ? duplicate() : new Error("This record already exists.");
      }
      group.forEach((x) => {
        tx[action === "add" ? "set" : "update"](collection, x.id, { ...x.data, lastTraceId: traceId });
        (x.extra || []).forEach((e) => tx.set(e.collection, e.id || newId(e.collection), { ...e.data, lastTraceId: traceId }));
      });
      tx.set("trace", traceId, traceLine({
        tab, subTab, action, collection,
        recordId: group[0].id,
        label: label(group.length),
        count: group.length,
        ids: records.flatMap((r) => [r.after.orderId, r.after.trackingId]).filter(Boolean).slice(0, 15),
        records: records.map((r) => ({
          label: labelOf(collection, r.after, r.id),
          ...(action === "edit" ? { changes: changedFields(r.before, r.after) } : {}),
        })),
        effect: effectOf(records, notes ? notes(group.length) : []),
      }));
    });
    done += group.length;
    onProgress?.(done);
  }
}
