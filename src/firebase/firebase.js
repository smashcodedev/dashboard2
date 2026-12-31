import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore
const db = getFirestore(app);

//Auth
const auth = getAuth(app);

// Local testing only (npm run dev -- --mode emulator); never on in a build.
const connectToAuthEmulator = (a) => {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATOR === "true") {
    connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  }
};
connectToAuthEmulator(auth);
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATOR === "true") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export { db, auth, connectToAuthEmulator };
