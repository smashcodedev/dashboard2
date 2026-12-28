import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

const accountLine = (user, action, label) => ({
  at: serverTimestamp(),
  uid: user.uid,
  email: user.email,
  tab: "Users",
  subTab: null,
  action,
  collection: "users",
  recordId: user.uid,
  label,
  changes: [],
  keywords: [String(user.email || "").toLowerCase(), action],
});

export const signUpLine = (user) => ({
  id: `signup_${user.uid}`,
  data: accountLine(user, "sign-up", "Signed up"),
});

/** A failed log line never blocks a sign-in. */
export const logSignIn = (user) =>
  setDoc(doc(collection(db, "trace")), accountLine(user, "sign-in", "Signed in")).catch(() => {
    console.warn("Could not log this sign-in.");
  });
