import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";
import { DEFAULT_ROLE } from "../../utils/roles";
import { logSignIn } from "../trace/accountTrace";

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

/* ---------- Actions ---------- */

export async function LoginWithEmail(email, password) {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email?.trim(), password);
    await logSignIn(user);
    return { success: true };
  } catch (err) {
    throw new Error(authMessage(err.code));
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
        // no profile: the account was not made by a super admin, so it gets no access
        else if (!snap.metadata.fromCache) onChange({ success: true, user: { ...base, role: DEFAULT_ROLE } });
      },
      failed
    );
  });
  return () => {
    stopProfile();
    stopAuth();
  };
}
