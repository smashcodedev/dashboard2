// One-time setup for accounts that existed before roles. Run it yourself; it needs no packages.
//
//   node scripts/setup-accounts.mjs              only prints what it would do
//   node scripts/setup-accounts.mjs --apply      does it
//   add --admin=you@example.com                  to make that account an admin (can be repeated)
//
// It needs a service account key (Firebase console > Project settings > Service accounts):
//   $env:GOOGLE_APPLICATION_CREDENTIALS = "D:\\somewhere-outside-the-project\\key.json"
// Never put that file inside the project or in Git.
//
// What it does: every sign-in account gets users/{uid}. No profile or an unknown role => "visitor".
// An admin or super admin is never lowered. Missing fields are filled in; nothing else is changed.
// These writes use your key, so they do not appear in Trace User.
import fs from "node:fs";
import crypto from "node:crypto";

const apply = process.argv.includes("--apply");
const makeAdmin = process.argv.filter((a) => a.startsWith("--admin=")).map((a) => a.slice(8).trim().toLowerCase());
const unknown = process.argv.slice(2).filter((a) => a !== "--apply" && !a.startsWith("--admin="));
if (unknown.length) throw new Error(`Unknown option: ${unknown.join(" ")}`);

const emulator = process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST;

async function connect() {
  if (emulator) {
    return {
      projectId: process.env.GCLOUD_PROJECT || "demo-audit",
      token: "owner",
      firestore: `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1`,
      auth: `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1`,
    };
  }
  const file = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!file) throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS to your service account key file.");
  const key = JSON.parse(fs.readFileSync(file, "utf8"));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const claim = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: key.client_email, scope: "https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const signature = crypto.sign("RSA-SHA256", Buffer.from(claim), key.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${claim}.${signature}` }),
  });
  if (!res.ok) throw new Error(`Google refused the key (${res.status}).`);
  return {
    projectId: key.project_id,
    token: (await res.json()).access_token,
    firestore: "https://firestore.googleapis.com/v1",
    auth: "https://identitytoolkit.googleapis.com/v1",
  };
}

const { projectId, token, firestore, auth } = await connect();
const call = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Request failed (${res.status}): ${(await res.json().catch(() => ({})))?.error?.message || ""}`);
  return res.json();
};

const accounts = [];
let next = "";
do {
  const page = await call(`${auth}/projects/${projectId}/accounts:batchGet?maxResults=500${next ? `&nextPageToken=${next}` : ""}`);
  accounts.push(...(page?.users || []));
  next = page?.nextPageToken || "";
} while (next);

const users = `${firestore}/projects/${projectId}/databases/(default)/documents/users`;
console.log(`Project: ${projectId}${emulator ? " (emulator)" : ""}. ${accounts.length} account(s). ${apply ? "APPLYING." : "Dry run: nothing is changed."}\n`);

let admins = 0;
let changed = 0;
for (const account of accounts) {
  const { localId: uid, email = "" } = account;
  const fields = (await call(`${users}/${uid}`))?.fields;
  const oldRole = fields?.role?.stringValue;
  const clean = String(oldRole || "").trim().toLowerCase();
  let role = clean === "admin" || clean === "super-admin" ? clean : "visitor";
  if (makeAdmin.includes(email.toLowerCase()) && role === "visitor") role = "admin";
  if (role !== "visitor") admins++;

  const update = {};
  if (role !== oldRole) update.role = { stringValue: role };
  if (!fields?.uid) update.uid = { stringValue: uid };
  if (!fields?.email) update.email = { stringValue: email };
  if (!fields?.name) update.name = { stringValue: account.displayName || "" };
  if (!fields?.createdAt) update.createdAt = { timestampValue: new Date(Number(account.createdAt) || Date.now()).toISOString() };
  for (const f of ["approvedBy", "approvedAt"]) if (!fields?.[f]) update[f] = { nullValue: null };
  // don't rewrite empty values that are already there
  for (const f of Object.keys(update)) if (fields && f in fields && f !== "role") delete update[f];

  const names = Object.keys(update);
  const what = !fields ? `new profile as ${role}` : update.role ? `role "${oldRole ?? "none"}" -> "${role}"` : names.length ? `fill in ${names.join(", ")}` : `no change (${role})`;
  console.log(`${email || uid}: ${what}`);
  if (!names.length) continue;
  changed++;
  if (apply) {
    const mask = names.map((f) => `updateMask.fieldPaths=${f}`).join("&");
    await call(`${users}/${uid}?${mask}`, { method: "PATCH", body: JSON.stringify({ fields: update }) });
  }
}

for (const email of makeAdmin) if (!accounts.some((a) => a.email?.toLowerCase() === email)) console.log(`\nNo account with the email ${email}.`);
console.log(`\n${changed} profile(s) ${apply ? "written" : "would be written"}. Admins and super admins afterwards: ${admins}.`);
if (!admins) console.log("WARNING: nobody would be an admin. Run again with --admin=your@email before going live.");
if (!apply && changed) console.log("Run again with --apply to do it.");
