// Security rules tests, on the emulator, using the real file ../../firestore.rules (the draft that replaces the open test-mode rules).
import { describe, it, beforeAll, afterAll, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { buildMovementLine } from "../../src/api/StockHistory/buildMovementLine.js";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";

let env;
const rules = fs.readFileSync(path.resolve(import.meta.dirname, "../../firestore.rules"), "utf8");

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-audit", firestore: { rules, host: "127.0.0.1", port: 8080 } });
});
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", "admin1"), { role: "admin", email: "a@x.com" });
    await setDoc(doc(db, "users", "staff1"), { role: "viewer", email: "s@x.com" });
    await setDoc(doc(db, "sales", "s1"), { orderId: "X", totalAmount: 1000, phone: "0300" });
    await setDoc(doc(db, "ordersFromWebsite", "w1"), { products: [{ title: "Magic Mug", quantity: 1, price: 1200 }], phone: "0300" });
    await setDoc(doc(db, "stockMovements", "m1"), { type: "sale", product: "Magic Mug", qtyChange: -1, before: 5, after: 4 });
  });
});

const admin = () => env.authenticatedContext("admin1").firestore();
const staff = () => env.authenticatedContext("staff1").firestore();
const stranger = () => env.authenticatedContext("nobody").firestore(); // signed in, no profile
const anon = () => env.unauthenticatedContext().firestore();

const COLLECTIONS = ["sales", "inventory", "things", "assests", "marketing", "payments", "damag", "costing"];

describe("dashboard data is for admins only", () => {
  for (const c of COLLECTIONS) {
    it(`${c}: admin can read, write, delete; everyone else is refused`, async () => {
      await assertSucceeds(setDoc(doc(admin(), c, "t1"), { a: 1 }));
      await assertSucceeds(getDoc(doc(admin(), c, "t1")));
      await assertSucceeds(deleteDoc(doc(admin(), c, "t1")));
      for (const who of [anon, staff, stranger]) {
        await assertFails(getDoc(doc(who(), c, "s1")));
        await assertFails(setDoc(doc(who(), c, "t2"), { a: 1 }));
        await assertFails(deleteDoc(doc(who(), c, "s1")));
      }
    });
  }
  it("a collection that is not on the list is closed, even to admins", async () => {
    await assertFails(setDoc(doc(admin(), "surprise", "x"), { a: 1 }));
    await assertFails(getDoc(doc(admin(), "surprise", "x")));
  });
  it("customer phone numbers in sales can't be read without logging in", async () => { await assertFails(getDoc(doc(anon(), "sales", "s1"))); });
});

describe("profiles", () => {
  it("you can read your own profile, not someone else's, and nobody can change a profile", async () => {
    await assertSucceeds(getDoc(doc(admin(), "users", "admin1")));
    await assertFails(getDoc(doc(admin(), "users", "staff1")));
    await assertFails(getDoc(doc(anon(), "users", "admin1")));
    await assertFails(setDoc(doc(staff(), "users", "staff1"), { role: "admin" })); // no promoting yourself
    await assertFails(updateDoc(doc(admin(), "users", "admin1"), { role: "admin" }));
  });
});

describe("website orders", () => {
  const order = { products: [{ title: "Magic Mug", quantity: 2, price: 1200 }], username: "A", phone: "0300", createdAt: Timestamp.now() };
  it("the public website (not logged in) can create an order with a list of products", async () => { await assertSucceeds(addDoc(collection(anon(), "ordersFromWebsite"), order)); });
  it("an order without products is refused", async () => {
    await assertFails(addDoc(collection(anon(), "ordersFromWebsite"), { username: "A" }));
    await assertFails(addDoc(collection(anon(), "ordersFromWebsite"), { ...order, products: [] }));
    await assertFails(addDoc(collection(anon(), "ordersFromWebsite"), { ...order, products: "Magic Mug" }));
  });
  it("only admins can read, change or delete orders (customer names and phones stay private)", async () => {
    await assertFails(getDoc(doc(anon(), "ordersFromWebsite", "w1")));
    await assertFails(updateDoc(doc(anon(), "ordersFromWebsite", "w1"), { active: true }));
    await assertFails(deleteDoc(doc(anon(), "ordersFromWebsite", "w1")));
    await assertFails(getDoc(doc(staff(), "ordersFromWebsite", "w1")));
    await assertSucceeds(getDoc(doc(admin(), "ordersFromWebsite", "w1")));
    await assertSucceeds(updateDoc(doc(admin(), "ordersFromWebsite", "w1"), { active: true }));
  });
});

describe("Stock History lines", () => {
  const line = (over = {}) => ({ userId: "admin1", createdAt: serverTimestamp(), type: "sale", product: "Magic Mug", qtyChange: -2, before: 20, after: 18, ...over });
  it("an admin can add a correct line", async () => { await assertSucceeds(addDoc(collection(admin(), "stockMovements"), line())); });
  it("nobody can change or delete a line, not even an admin", async () => {
    await assertFails(updateDoc(doc(admin(), "stockMovements", "m1"), { qtyChange: 5 }));
    await assertFails(deleteDoc(doc(admin(), "stockMovements", "m1")));
    await assertFails(updateDoc(doc(staff(), "stockMovements", "m1"), { qtyChange: 5 }));
  });
  it("only admins can add or read lines", async () => {
    await assertFails(addDoc(collection(staff(), "stockMovements"), line({ userId: "staff1" })));
    await assertFails(addDoc(collection(anon(), "stockMovements"), line()));
    await assertFails(getDoc(doc(staff(), "stockMovements", "m1")));
    await assertSucceeds(getDoc(doc(admin(), "stockMovements", "m1")));
  });
  it("the line must carry the signed-in person's own id (no writing as someone else)", async () => {
    await assertFails(addDoc(collection(admin(), "stockMovements"), line({ userId: "someone-else" })));
  });
  it("the time must be the server's time (no back-dating)", async () => {
    await assertFails(addDoc(collection(admin(), "stockMovements"), line({ createdAt: Timestamp.fromDate(new Date("2025-01-01")) })));
  });
  it("the numbers must add up: before + change = after", async () => {
    await assertFails(addDoc(collection(admin(), "stockMovements"), line({ after: 19 })));
  });
  it("a manual change (adjustment, damage, count, correction, cancel, write-off) needs a reason of at least 3 letters", async () => {
    for (const type of ["adjustment", "damage", "count", "correction", "cancel", "write-off"]) {
      await assertFails(addDoc(collection(admin(), "stockMovements"), line({ type })));
      await assertFails(addDoc(collection(admin(), "stockMovements"), line({ type, reason: "ab" })));
      await assertSucceeds(addDoc(collection(admin(), "stockMovements"), line({ type, reason: "Broken while packing" })));
    }
  });
  it("text instead of numbers is refused", async () => { await assertFails(addDoc(collection(admin(), "stockMovements"), line({ qtyChange: "-2" }))); });

  it("lines made by the app (buildMovementLine) are accepted by the rules, for every type", async () => {
    const user = { uid: "admin1", email: "a@x.com" };
    for (const type of ["opening", "purchase", "sale", "return"]) await assertSucceeds(addDoc(collection(admin(), "stockMovements"), buildMovementLine({ user, type, product: "Magic Mug", qtyChange: 3, before: 10 })));
    for (const type of ["adjustment", "damage", "count", "correction", "cancel", "write-off", "purchase-edit", "purchase-delete", "sale-edit", "sale-delete"])
      await assertSucceeds(addDoc(collection(admin(), "stockMovements"), buildMovementLine({ user, type, product: "Magic Mug", qtyChange: -2, before: 10, reason: "Checked by hand" })));
  });
  it("edits and deletes of a purchase or sale need a reason too (rules)", async () => {
    for (const type of ["purchase-edit", "purchase-delete", "sale-edit", "sale-delete"])
      await assertFails(addDoc(collection(admin(), "stockMovements"), line({ type })));
  });
});

describe("Order status history rows (add-only)", () => {
  const row = (over = {}) => ({ saleId: "s1", orderId: "X", trackingId: "T1", previousStatus: "Packed", newStatus: "In-Progress", updatedBy: "a@x.com", changedAt: serverTimestamp(), ...over });
  it("an admin can add a row stamped with the server time", async () => { await assertSucceeds(addDoc(collection(admin(), "orderStatusHistory"), row())); });
  it("a row with a made-up time, or without a new status, is refused", async () => {
    await assertFails(addDoc(collection(admin(), "orderStatusHistory"), row({ changedAt: Timestamp.fromMillis(1000) })));
    await assertFails(addDoc(collection(admin(), "orderStatusHistory"), row({ newStatus: 5 })));
  });
  it("only admins can add or read; nobody can change or delete a row", async () => {
    await assertFails(addDoc(collection(staff(), "orderStatusHistory"), row()));
    await assertFails(addDoc(collection(anon(), "orderStatusHistory"), row()));
    let id;
    await env.withSecurityRulesDisabled(async (ctx) => { id = (await addDoc(collection(ctx.firestore(), "orderStatusHistory"), { newStatus: "Delivered" })).id; });
    await assertSucceeds(getDoc(doc(admin(), "orderStatusHistory", id)));
    await assertFails(getDoc(doc(staff(), "orderStatusHistory", id)));
    await assertFails(updateDoc(doc(admin(), "orderStatusHistory", id), { newStatus: "x" }));
    await assertFails(deleteDoc(doc(admin(), "orderStatusHistory", id)));
  });
});
