import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../../firebase/firebase";
import { doc, getDoc } from "firebase/firestore";

export async function LoginWithEmail(email, password) {
  try {
    const { user } = await signInWithEmailAndPassword(
      auth,
      email?.trim(),
      password
    );

    return { success: true, user };
  } catch (err) {
    console.log(err)
    // Friendly error message handling
    let message = "Something went wrong";

    if (err.code === "auth/invalid-email") message = "Invalid email format.";
    if (err.code === "auth/user-not-found") message = "User does not exist.";
    if (err.code === "auth/wrong-password") message = "Incorrect password.";
    if (err.code === "auth/missing-password") message = "Password required.";

    throw new Error(message);
  }
}

export async function GetCurrentUser() {
  try {
    const userRaw = await new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        unsubscribe();
        resolve(currentUser);
      });
    });

    if (!userRaw) {
      return { success: false, error: "No user is logged in." };
    }


    const userDocRef = doc(db, "users", userRaw.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      return {
        success: true,
        user: {
          uid: userRaw.uid,
          email: userRaw.email,
          role: "unknown",
        },
      };
    }

    const user = {
      uid: userRaw.uid,
      email: userRaw.email,
      ...userDoc.data(),
    };

    return { success: true, user };
  } catch (err) {
    console.log(err);
    return { success: false, error: "Failed to get current user." };
  }
}
