// ONE COMMAND:  cd audit-tests && npm run scenario
// Starts a throw-away Firestore emulator (project demo-audit, no real keys), wipes it, runs the scenario
// in three time zones (Pakistan, UTC, New York), then builds scenario/out/RESULTS.md. Safe to rerun any time.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const auditDir = path.resolve(here, "..");
const sep = process.platform === "win32" ? ";" : ":";
const env = { ...process.env, VITE_FIREBASE_API_KEY: "fake-demo-key-not-real", VITE_FIREBASE_PROJECT_ID: "demo-audit", VITE_FIREBASE_APP_ID: "1:1:web:demo" };

// portable JDK 21 lives next to the repo folder if present (D:\ecommerce\jdk21)
const jdkRoot = path.resolve(auditDir, "..", "..", "jdk21");
if (!env.JAVA_HOME && fs.existsSync(jdkRoot)) {
  const sub = fs.readdirSync(jdkRoot).find((d) => fs.existsSync(path.join(jdkRoot, d, "bin")));
  if (sub) { env.JAVA_HOME = path.join(jdkRoot, sub); env.PATH = path.join(env.JAVA_HOME, "bin") + sep + env.PATH; }
}
fs.rmSync(path.join(here, "out"), { recursive: true, force: true });

const zones = (process.env.SCEN_ZONES || "Asia/Karachi,UTC,America/New_York").split(",");
for (const tz of zones) {
  console.log(`\n=== scenario in time zone ${tz} ===`);
  const r = spawnSync("npx", ["firebase", "emulators:exec", "--only", "firestore", "--project", "demo-audit", "\"npx vitest run scenario/scenario.test.jsx\""], {
    cwd: auditDir, stdio: "inherit", shell: true, env: { ...env, TZ: tz, SCEN_LABEL: tz },
  });
  if (r.status !== 0) console.log(`(zone ${tz} exited with status ${r.status})`);
}
spawnSync("node", ["scenario/report-gen.mjs"], { cwd: auditDir, stdio: "inherit", shell: true });
console.log("\nDone. See audit-tests/scenario/out/RESULTS.md and the *.json files. Emulator data is discarded when each run ends.");
