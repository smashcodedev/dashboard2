// A small interface over a Firestore transaction, so every traced write has a single code path.
import { collection, doc, runTransaction } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

export const newId = (col) => doc(collection(db, col)).id;

/** All-or-nothing save. fn gets { get, set, update, delete }; reads must come first. */
export const transact = (fn) =>
  runTransaction(db, (tx) =>
    fn({
      get: async (col, id) => {
        const snap = await tx.get(doc(db, col, id));
        return snap.exists() ? snap.data() : null;
      },
      set: (col, id, data) => tx.set(doc(db, col, id), data),
      update: (col, id, data) => tx.update(doc(db, col, id), data),
      delete: (col, id) => tx.delete(doc(db, col, id)),
    })
  );

export const currentUser = () => {
  const u = auth.currentUser;
  if (!u) throw new Error("Please sign in again.");
  return { uid: u.uid, email: u.email };
};
