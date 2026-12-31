import { deleteApp, initializeApp } from "firebase/app";
import { createUserWithEmailAndPassword, deleteUser, getAuth, inMemoryPersistence, setPersistence, signOut } from "firebase/auth";
import { serverTimestamp } from "firebase/firestore";
import { auth, connectToAuthEmulator } from "../../firebase/firebase";
import { authMessage } from "../Auth/Auth";
import { currentUser } from "../trace/store";
import { tracedWrite } from "../trace/tracedWrite";

/**
 * A super admin creates a sign-in account for someone else.
 * The account is made on a second, throw-away Firebase app so the super admin stays signed in.
 * firestore.rules lets only a super admin save the profile; without a profile an account sees nothing.
 */
export const createAccount = async ({ name = "", email, password }) => {
  const app = initializeApp(auth.app.options, `create-account-${Date.now()}`);
  const other = getAuth(app);
  connectToAuthEmulator(other);
  try {
    await setPersistence(other, inMemoryPersistence);
    const { user } = await createUserWithEmailAndPassword(other, email.trim(), password).catch((err) => {
      throw new Error(err.code === "auth/email-already-in-use" ? "This email already has an account. Approve it in the list below." : authMessage(err.code));
    });
    try {
      const me = currentUser();
      await tracedWrite({
        tab: "Users",
        subTab: "Accounts",
        action: "add",
        collection: "users",
        fixedId: user.uid,
        data: {
          uid: user.uid,
          email: user.email,
          name: name.trim().slice(0, 100),
          role: "admin",
          createdAt: serverTimestamp(),
          approvedBy: me.uid,
          approvedAt: serverTimestamp(),
        },
        label: () => `account for ${user.email}`,
        notes: () => ["This person can sign in and use the dashboard."],
      });
    } catch (err) {
      // don't leave a sign-in account with no profile behind
      await deleteUser(user).catch(() => {});
      throw new Error("Could not save the account. Only a super admin can create one.");
    }
    await signOut(other).catch(() => {});
    return { email: user.email };
  } finally {
    await deleteApp(app).catch(() => {});
  }
};
