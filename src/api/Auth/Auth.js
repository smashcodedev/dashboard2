import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, onSnapshot, serverTimestamp, writeBatch } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";
import { DEFAULT_ROLE } from "../../utils/roles";
import { logSignIn, signUpLine } from "../trace/accountTrace";

const MESSAGES = {
  "auth/invalid-email": "Invalid email format.",
  "auth/missing-password": "Password required.",
  // Firebase does not say which of the two is wrong
  "auth/invalid-credential": "Wrong email or password.",
  "auth/invalid-login-credentials": "Wrong email or password.",
  "auth/wrong-password": "Wrong email or password.",
  "auth/user-not-found": "Wrong email or password.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests": "Too many tries. Please wait a few minutes and try again.",
  "auth/network-request-failed": "No internet connection. Please try again.",
  "auth/email-already-in-use": "This email already has an account. Please sign in.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/operation-not-allowed": "Email sign-up is turned off in Firebase.",
};
export const authMessage = (code) => MESSAGES[code] || "Something went wrong. Please try again.";

/* ---------- Profile (users/{uid}) ---------- */

let pendingName = "";
const creating = new Map(); // uid → promise, so the document is created only once

/** Creates users/{uid} as a visitor, with its sign-up line, if it doesn't exist. */
const ensureProfile = (user) => {
  if (!creating.has(user.uid)) {
    const run = async () => {
      const ref = doc(db, "users", user.uid);
      if ((await getDoc(ref)).exists()) return;
      const line = signUpLine(user);
      const batch = writeBatch(db);
      batch.set(ref, {
        uid: user.uid,
        email: user.email,
        name: pendingName,
        role: DEFAULT_ROLE,
        createdAt: serverTimestamp(),
        approvedBy: null,
        approvedAt: null,
        lastTraceId: line.id,
      });
      batch.set(doc(db, "trace", line.id), line.data);
      await batch.commit();
    };
    creating.set(user.uid, run().finally(() => creating.delete(user.uid)));
  }
  return creating.get(user.uid);
};

/* ---------- Actions ---------- */

export async function LoginWithEmail(email, password) {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email?.trim(), password);
    await ensureProfile(user).catch(() => {});
    await logSignIn(user);
    return { success: true };
  } catch (err) {
    throw new Error(authMessage(err.code));
  }
}

export async function SignUpWithEmail({ name = "", email, password }) {
  pendingName = name.trim().slice(0, 100);
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email?.trim(), password);
    await ensureProfile(user);
    return { success: true };
  } catch (err) {
    throw new Error(authMessage(err.code));
  } finally {
    pendingName = "";
  }
}

export const SignOut = () => signOut(auth);

/**
 * Live session: calls back on sign-in, sign-out and whenever the user's own
 * document changes, so a new role applies at once. Returns a stop function.
 */
export function watchSession(onChange) {
  let stopProfile = () => {};
  const stopAuth = onAuthStateChanged(auth, (user) => {
    stopProfile();
    stopProfile = () => {};
    if (!user) {
      onChange({ success: false });
      return;
    }
    const base = { uid: user.uid, email: user.email };
    const failed = () => onChange({ success: true, user: { ...base, role: "unknown" } });
    stopProfile = onSnapshot(
      doc(db, "users", user.uid),
      (snap) => {
        if (snap.exists()) onChange({ success: true, user: { ...snap.data(), ...base } });
        else if (!snap.metadata.fromCache) ensureProfile(user).catch(failed);
      },
      failed
    );
  });
  return () => {
    stopProfile();
    stopAuth();
  };
}
