// Security rules tests, on the emulator, using the real file ../../firestore.rules (npm run test:rules).
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { buildMovementLine } from "../../src/api/StockHistory/buildMovementLine.js";
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where,
  writeBatch, runTransaction, serverTimestamp, Timestamp,
} from "firebase/firestore";

let env;
const rules = fs.readFileSync(path.resolve(import.meta.dirname, "../../firestore.rules"), "utf8");
const COLLECTIONS = ["sales", "payments", "marketing", "damag", "inventory", "assests", "things", "costing", "ordersFromWebsite"];
const dbFor = (uid) => (uid ? env.authenticatedContext(uid, { email: `${uid}@x.test` }) : env.unauthenticatedContext()).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const userDoc = (uid, role) => ({ uid, email: `${uid}@x.test`, name: "", role, createdAt: new Date(), approvedBy: null, approvedAt: null });
const line = (uid, over = {}) => ({
  at: serverTimestamp(), uid, email: `${uid}@x.test`, tab: "Sales", subTab: null, action: "add",
  collection: "sales", recordId: "new", label: "Sale", changes: [], keywords: [], ...over,
});
/** One save = the change + its line. */
const save = (db, uid, { col = "sales", id = "new", action = "add", data = { a: 1 }, lineId = "t1", over = {}, delId } = {}) => {
  const b = writeBatch(db);
  const ref = doc(db, col, id);
  const tid = action === "delete" ? delId || `del_${col}_${id}` : lineId;
  if (action === "add") b.set(ref, { ...data, lastTraceId: tid });
  if (action === "edit") b.update(ref, { ...data, lastTraceId: tid });
  if (action === "delete") b.delete(ref);
  b.set(doc(db, "trace", tid), line(uid, { action, collection: col, recordId: id, ...over }));
  return b.commit();
};
const changeRole = (db, by, target, role, over = {}, lineOver = {}) => {
  const b = writeBatch(db);
  b.update(doc(db, "users", target), { role, approvedBy: by, approvedAt: serverTimestamp(), lastTraceId: "r1", ...over });
  b.set(doc(db, "trace", "r1"), line(by, { tab: "Users", action: "edit", collection: "users", recordId: target, ...lineOver }));
  return b.commit();
};
const SECRET = "test-only-password";
const proofOf = (password, uid) => createHash("sha256").update(`${password}:${uid}`).digest("hex");
const makeSuper = (db, by, target, password, { skipProof, proof = {} } = {}) => {
  const b = writeBatch(db);
  b.update(doc(db, "users", target), { role: "super-admin", approvedBy: by, approvedAt: serverTimestamp(), lastTraceId: "p1" });
  if (!skipProof) b.set(doc(db, "superProofs", target), { proof: proofOf(password, target), at: serverTimestamp(), lastTraceId: "p1", ...proof });
  b.set(doc(db, "trace", "p1"), line(by, { tab: "Users", action: "edit", collection: "users", recordId: target }));
  return b.commit();
};
/** A super admin makes someone's profile, with its line. */
const createProfile = (db, by, uid, over = {}) => {
  const b = writeBatch(db);
  b.set(doc(db, "users", uid), { ...userDoc(uid, "admin"), createdAt: serverTimestamp(), approvedBy: by, approvedAt: serverTimestamp(), lastTraceId: "c1", ...over });
  b.set(doc(db, "trace", "c1"), line(by, { tab: "Users", action: "add", collection: "users", recordId: uid }));
  return b.commit();
};

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-audit", firestore: { rules, host: "127.0.0.1", port: Number(process.env.FS_PORT || 8080) } });
});
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    for (const [uid, role] of [["boss", "admin"], ["boss2", "admin"], ["vic", "visitor"], ["chief", "super-admin"]]) await setDoc(doc(db, "users", uid), userDoc(uid, role));
    await setDoc(doc(db, "secrets/superAdmin"), { password: SECRET });
    await setDoc(doc(db, "sales/s1"), { orderId: "ORD-1", phone: "0300" });
    await setDoc(doc(db, "ordersFromWebsite/w1"), { products: [{ title: "Magic Mug" }] });
    await setDoc(doc(db, "stockMovements/m1"), { type: "sale", qtyChange: -1 });
    await setDoc(doc(db, "orderStatusHistory/h1"), { newStatus: "Packed" });
    await setDoc(doc(db, "trace/old"), { at: new Date(), uid: "boss" });
  });
});

describe("business data", () => {
  it.each(COLLECTIONS)("%s: only an admin can read, and writes need their line", async (col) => {
    await seed((db) => setDoc(doc(db, col, "x"), { a: 1 }));
    for (const uid of ["vic", "stranger", null]) {
      const db = dbFor(uid);
      await assertFails(getDocs(collection(db, col)));
      await assertFails(getDoc(doc(db, col, "x")));
      await assertFails(updateDoc(doc(db, col, "x"), { a: 2 }));
      await assertFails(deleteDoc(doc(db, col, "x")));
      if (uid) {
        await assertFails(save(db, uid, { col }));
        await assertFails(save(db, uid, { col, id: "x", action: "edit" }));
        await assertFails(save(db, uid, { col, id: "x", action: "delete" }));
      }
    }
    for (const uid of ["boss", "chief"]) await assertSucceeds(getDocs(collection(dbFor(uid), col)));
    const db = dbFor("boss");
    await assertSucceeds(save(db, "boss", { col, lineId: "a" }));
    await assertSucceeds(save(db, "boss", { col, id: "x", action: "edit", lineId: "b" }));
    await assertFails(save(db, "boss", { col, id: "x", action: "delete" })); // the id must include the record's last line
    await assertSucceeds(save(db, "boss", { col, id: "x", action: "delete", delId: `del_${col}_x_b` }));
  });
  it("the same id can be added and deleted again", async () => {
    const db = dbFor("boss");
    await assertSucceeds(save(db, "boss", { id: "fixed", lineId: "one" }));
    await assertSucceeds(save(db, "boss", { id: "fixed", action: "delete", delId: "del_sales_fixed_one" }));
    await assertSucceeds(save(db, "boss", { id: "fixed", lineId: "two" }));
    await assertSucceeds(save(db, "boss", { id: "fixed", action: "delete", delId: "del_sales_fixed_two" }));
  });
  it("unknown collections are denied, even for admins", async () => {
    await assertFails(getDocs(collection(dbFor("boss"), "other")));
    await assertFails(save(dbFor("boss"), "boss", { col: "other" }));
  });
});

describe("website orders", () => {
  const order = { products: [{ title: "Magic Mug", quantity: 2 }], phone: "0300", createdAt: Timestamp.now() };
  it("the public website can create an order, and nothing else", async () => {
    await assertSucceeds(addDoc(collection(dbFor(null), "ordersFromWebsite"), order));
    await assertFails(addDoc(collection(dbFor(null), "ordersFromWebsite"), { ...order, products: [] }));
    await assertFails(addDoc(collection(dbFor(null), "ordersFromWebsite"), { phone: "1" }));
    await assertFails(getDoc(doc(dbFor(null), "ordersFromWebsite/w1")));
    await assertFails(updateDoc(doc(dbFor(null), "ordersFromWebsite/w1"), { active: true }));
    await assertFails(deleteDoc(doc(dbFor(null), "ordersFromWebsite/w1")));
  });
});

describe("add-only histories", () => {
  const movement = (over = {}) => ({ userId: "boss", createdAt: serverTimestamp(), type: "sale", product: "Magic Mug", qtyChange: -2, before: 20, after: 18, ...over });
  const add = (data, uid = "boss") => save(dbFor(uid), uid, { col: "stockMovements", id: `m${Math.random()}`.replace(".", ""), lineId: `l${Math.random()}`.replace(".", ""), data, over: { tab: "Inventory" } });
  it("stock lines: correct numbers, own id, server time, reason for manual changes, and a trace line", async () => {
    await assertSucceeds(add(movement()));
    await assertFails(addDoc(collection(dbFor("boss"), "stockMovements"), movement()));
    await assertFails(add(movement({ userId: "boss2" })));
    await assertFails(add(movement({ createdAt: Timestamp.fromDate(new Date("2025-01-01")) })));
    await assertFails(add(movement({ after: 19 })));
    await assertFails(add(movement({ qtyChange: "-2" })));
    for (const type of ["adjustment", "damage", "count", "correction", "cancel", "write-off", "purchase-edit", "purchase-delete", "sale-edit", "sale-delete"]) {
      await assertFails(add(movement({ type })));
      await assertFails(add(movement({ type, reason: "ab" })));
      await assertSucceeds(add(movement({ type, reason: "Checked by hand" })));
    }
    const user = { uid: "boss", email: "boss@x.test" };
    await assertSucceeds(add(buildMovementLine({ user, type: "purchase", product: "Magic Mug", qtyChange: 3, before: 10 })));
  });
  it("nobody changes or deletes stock lines or status history", async () => {
    for (const uid of ["chief", "boss", "vic", null]) {
      for (const p of ["stockMovements/m1", "orderStatusHistory/h1"]) {
        await assertFails(updateDoc(doc(dbFor(uid), p), { x: 1 }));
        await assertFails(deleteDoc(doc(dbFor(uid), p)));
      }
    }
    await assertFails(getDoc(doc(dbFor("vic"), "stockMovements/m1")));
    await assertFails(getDocs(collection(dbFor("vic"), "orderStatusHistory")));
  });
});

describe("a change and its log line go together", () => {
  it("no change without a line", async () => {
    const db = dbFor("boss");
    await assertFails(setDoc(doc(db, "sales/n"), { a: 1 }));
    await assertFails(updateDoc(doc(db, "sales/s1"), { a: 1 }));
    await assertFails(updateDoc(doc(db, "sales/s1"), { a: 1, lastTraceId: "old" }));
    await assertFails(deleteDoc(doc(db, "sales/s1")));
  });
  it("no line without a change", async () => {
    const db = dbFor("boss");
    await assertFails(setDoc(doc(db, "trace/t"), line("boss")));
    await assertFails(setDoc(doc(db, "trace/t"), line("boss", { action: "edit", recordId: "s1" })));
    await assertFails(setDoc(doc(db, "trace/del_sales_s1"), line("boss", { action: "delete", recordId: "s1" })));
  });
  it("a line cannot lie about who, when, which action or which record", async () => {
    const db = dbFor("boss");
    for (const over of [{ uid: "boss2" }, { email: "boss2@x.test" }, { at: new Date(2020, 1, 1) }, { action: "edit" }, { recordId: "s1" }, { password: "x" }]) {
      await assertFails(save(db, "boss", { over }));
    }
    await assertFails(save(db, "boss", { id: "s1", action: "edit", over: { action: "add" } }));
  });
});

describe("trace", () => {
  it("nobody can edit or delete a line", async () => {
    for (const uid of ["chief", "boss", "vic", null]) {
      await assertFails(updateDoc(doc(dbFor(uid), "trace/old"), { label: "x" }));
      await assertFails(deleteDoc(doc(dbFor(uid), "trace/old")));
    }
  });
  it("a super admin reads every line, an admin only their own, others nothing", async () => {
    await assertSucceeds(getDocs(collection(dbFor("chief"), "trace")));
    const mine = (uid, of) => getDocs(query(collection(dbFor(uid), "trace"), where("uid", "==", of)));
    await assertSucceeds(mine("boss", "boss"));
    await assertFails(mine("boss2", "boss"));
    await assertFails(getDoc(doc(dbFor("boss2"), "trace/old")));
    await assertFails(getDocs(collection(dbFor("boss"), "trace")));
    await assertFails(mine("vic", "vic"));
    await assertFails(getDocs(collection(dbFor(null), "trace")));
  });
  it("sign-in lines: own account and fixed text only", async () => {
    const ok = { tab: "Users", action: "sign-in", collection: "users", recordId: "vic", label: "Signed in" };
    const db = dbFor("vic");
    await assertSucceeds(setDoc(doc(db, "trace/i1"), line("vic", ok)));
    await assertFails(setDoc(doc(db, "trace/i2"), line("vic", { ...ok, label: "free text" })));
    await assertFails(setDoc(doc(db, "trace/i3"), line("vic", { ...ok, changes: [{ a: 1 }] })));
    await assertFails(setDoc(doc(db, "trace/i4"), line("vic", { ...ok, recordId: "boss" })));
    await assertFails(setDoc(doc(db, "trace/i5"), line("vic", { ...ok, effect: {} })));
    await assertFails(setDoc(doc(dbFor(null), "trace/i6"), line("vic", ok)));
  });
});

describe("users and roles", () => {
  it("only a super admin creates an account's profile; nobody signs up alone", async () => {
    await assertFails(createProfile(dbFor("neu"), "neu", "neu"));
    await assertFails(createProfile(dbFor("vic"), "vic", "neu"));
    await assertFails(createProfile(dbFor("boss"), "boss", "neu"));
    await assertFails(createProfile(dbFor(null), "x", "neu"));
    for (const over of [{ role: "super-admin" }, { approvedBy: "boss" }, { extra: 1 }]) {
      await assertFails(createProfile(dbFor("chief"), "chief", "neu", over));
    }
    await assertSucceeds(createProfile(dbFor("chief"), "chief", "neu"));
  });
  it("a user reads only their own document; admins read all", async () => {
    await assertSucceeds(getDoc(doc(dbFor("vic"), "users/vic")));
    await assertFails(getDoc(doc(dbFor("vic"), "users/boss")));
    await assertFails(getDocs(collection(dbFor("vic"), "users")));
    await assertFails(getDoc(doc(dbFor(null), "users/vic")));
    await assertSucceeds(getDocs(collection(dbFor("boss"), "users")));
  });
  it("nobody changes their own role, visitors change nobody", async () => {
    await assertFails(changeRole(dbFor("vic"), "vic", "vic", "admin"));
    await assertFails(changeRole(dbFor("boss"), "boss", "boss", "visitor"));
    await assertFails(changeRole(dbFor("vic"), "vic", "boss", "visitor"));
    await assertFails(updateDoc(doc(dbFor(null), "users/vic"), { role: "admin" }));
  });
  it("an admin approves and demotes others, strictly", async () => {
    const db = dbFor("boss");
    await assertFails(changeRole(db, "boss", "vic", "owner"));
    await assertFails(changeRole(db, "boss", "vic", "admin", { approvedBy: "boss2" }));
    await assertFails(changeRole(db, "boss", "vic", "admin", { email: "z@x.test" }));
    await assertFails(changeRole(db, "boss", "vic", "admin", {}, { recordId: "boss2" }));
    await assertFails(updateDoc(doc(db, "users/vic"), { role: "admin", approvedBy: "boss", approvedAt: serverTimestamp() }));
    await assertSucceeds(changeRole(db, "boss", "vic", "admin"));
    await assertFails(changeRole(db, "boss", "chief", "admin"));
  });
  it("super admin: only an admin becomes one, only with the password", async () => {
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", "wrong"));
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", SECRET, { skipProof: true }));
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", SECRET, { proof: { at: new Date() } }));
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", SECRET, { proof: { proof: proofOf(SECRET, "boss2") } }));
    await assertFails(makeSuper(dbFor("vic"), "vic", "vic", SECRET));
    await assertFails(makeSuper(dbFor("boss"), "boss", "vic", SECRET));
    await assertFails(changeRole(dbFor("chief"), "chief", "boss", "super-admin"));
    await assertSucceeds(makeSuper(dbFor("boss"), "boss", "boss", SECRET));
  });
  it("an old proof does not work again, and no password means no super admin", async () => {
    await seed((db) => setDoc(doc(db, "superProofs/boss"), { proof: proofOf(SECRET, "boss"), at: new Date() }));
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", SECRET, { skipProof: true }));
    await seed((db) => deleteDoc(doc(db, "secrets/superAdmin")));
    await assertFails(makeSuper(dbFor("boss"), "boss", "boss", SECRET));
  });
  it("nobody can read or write the password or read the proofs", async () => {
    await seed((db) => setDoc(doc(db, "superProofs/boss"), { proof: "x" }));
    for (const uid of ["chief", "boss", "vic", null]) {
      for (const p of ["secrets/superAdmin", "superProofs/boss"]) {
        await assertFails(getDoc(doc(dbFor(uid), p)));
        await assertFails(deleteDoc(doc(dbFor(uid), p)));
      }
      await assertFails(setDoc(doc(dbFor(uid), "secrets/superAdmin"), { password: "mine-now" }));
    }
  });
  it("nobody can delete a user", async () => {
    for (const uid of ["chief", "boss", "vic", null]) await assertFails(deleteDoc(doc(dbFor(uid), "users/boss2")));
  });
  it("two admins demoting each other at once: one admin always remains", async () => {
    const demote = (by, target) => {
      const db = dbFor(by);
      return runTransaction(db, async (tx) => {
        await tx.get(doc(db, "users", by));
        await tx.get(doc(db, "users", target));
        tx.update(doc(db, "users", target), { role: "visitor", approvedBy: by, approvedAt: serverTimestamp(), lastTraceId: `d_${by}` });
        tx.set(doc(db, "trace", `d_${by}`), line(by, { tab: "Users", action: "edit", collection: "users", recordId: target }));
      });
    };
    const results = await Promise.allSettled([demote("boss", "boss2"), demote("boss2", "boss")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    let admins;
    await seed(async (db) => { admins = (await getDocs(query(collection(db, "users"), where("role", "==", "admin")))).size; });
    expect(admins).toBe(1);
  });
});
