import { collection, getDocs, limit, query, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { ROLES } from "../../utils/roles";
import { currentUser } from "../trace/store";
import { tracedWrite } from "../trace/tracedWrite";

const MAX_USERS = 500;

export const fetchUsers = async () => {
  const snap = await getDocs(query(collection(db, "users"), limit(MAX_USERS)));
  return snap.docs.map((d) => ({ ...d.data(), uid: d.id }));
};

const EFFECT = {
  "super-admin": "This person can now see everyone's activity on Trace User.",
  admin: "This person can use the dashboard, and sees only their own activity on Trace User.",
  visitor: "This person can no longer open the dashboard.",
};

const saveRole = (me, uid, role, more) =>
  tracedWrite({
    tab: "Users",
    subTab: "Roles",
    action: "edit",
    collection: "users",
    id: uid,
    data: { role, approvedBy: me.uid, approvedAt: serverTimestamp() },
    // Also reads my own document in the same save, so two admins can't demote each other at once
    guard: { collection: "users", id: me.uid },
    label: (user) => `role of ${user.email}: ${user.role} → ${role}`,
    notes: () => [EFFECT[role]],
    ...more,
  });

/** Changes someone's role. The rules refuse a change to your own role. */
export const setUserRole = async ({ uid, role }) => {
  if (!ROLES[role] || role === "super-admin") throw new Error("Unknown role.");
  const me = currentUser();
  if (uid === me.uid) throw new Error("You can't change your own role.");
  await saveRole(me, uid, role);
};

const sha256 = async (text) => {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/**
 * Makes an admin (also yourself) a super admin. The password itself is never saved
 * or logged: firestore.rules compares a hash of it with the real one.
 */
export const makeSuperAdmin = async ({ uid, password }) => {
  const proof = await sha256(`${password}:${uid}`);
  await saveRole(currentUser(), uid, "super-admin", {
    extra: () => [{ collection: "superProofs", id: uid, data: { proof, at: serverTimestamp() } }],
  });
};
