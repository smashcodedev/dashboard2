// Runs the REAL dashboard against the local Firebase emulators (no real data, no real keys). Not part of the app.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import appTailwind from "../../tailwind.config.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const req = createRequire(path.join(root, "package.json"));
const FB = path.join(root, "src/firebase/firebase.js").split("\\").join("/");

// Point the app's Firebase at the emulators through this dev server (same origin), without touching the app's code.
const toEmulators = () => ({
  name: "to-emulators",
  transform(code, id) {
    if (id.split("\\").join("/") !== FB) return null;
    return {
      code: `import { connectFirestoreEmulator } from "firebase/firestore";\nimport { connectAuthEmulator } from "firebase/auth";\n${code}\n` +
        `connectFirestoreEmulator(db, location.hostname, Number(location.port));\nconnectAuthEmulator(auth, location.origin, { disableWarnings: true });\n`,
      map: null,
    };
  },
});

export default defineConfig({
  root,
  plugins: [react(), toEmulators()],
  cacheDir: path.join(root, "node_modules/.vite-emu"),
  resolve: {
    // one copy of React and Firebase (the test folder has its own copies, which would break hooks)
    dedupe: ["react", "react-dom", "firebase", "@firebase/app", "@firebase/firestore", "@firebase/auth", "@tanstack/react-query"],
    alias: { react: path.join(root, "node_modules/react"), "react-dom": path.join(root, "node_modules/react-dom") },
  },
  optimizeDeps: { force: true },
  // Tailwind looks for class names relative to the folder the server was started in: give it absolute paths
  css: { postcss: { plugins: [req("tailwindcss")({ ...appTailwind, content: [path.join(root, "index.html"), path.join(root, "src/**/*.{js,ts,jsx,tsx}")].map((p) => p.split("\\").join("/")) }), req("autoprefixer")()] } },
  define: {
    "import.meta.env.VITE_FIREBASE_API_KEY": JSON.stringify("fake-key"),
    "import.meta.env.VITE_FIREBASE_AUTH_DOMAIN": JSON.stringify("demo-audit.firebaseapp.com"),
    "import.meta.env.VITE_FIREBASE_PROJECT_ID": JSON.stringify("demo-audit"),
    "import.meta.env.VITE_FIREBASE_STORAGE_BUCKET": JSON.stringify("demo-audit.appspot.com"),
    "import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID": JSON.stringify("0"),
    "import.meta.env.VITE_FIREBASE_APP_ID": JSON.stringify("1:0:web:0"),
  },
  server: {
    port: 5199, strictPort: true,
    proxy: {
      "/identitytoolkit.googleapis.com": "http://127.0.0.1:9099",
      "/securetoken.googleapis.com": "http://127.0.0.1:9099",
      "/emulator": "http://127.0.0.1:9099",
      "/google.firestore.v1.Firestore": "http://127.0.0.1:8080",
      "/v1/projects": "http://127.0.0.1:8080", // transactions and batch reads use this path
    },
  },
});
