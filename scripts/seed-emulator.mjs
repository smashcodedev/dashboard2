// Creates a test super admin in the LOCAL emulator only (project demo-dashboard).
const email = "boss@example.test";
const password = "local-test-1234";
const post = async (url, body, method = "POST") => {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer owner" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
};
const user = await post("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", { email, password, returnSecureToken: true });
const str = (v) => ({ stringValue: v });
await post(`http://127.0.0.1:8080/v1/projects/demo-dashboard/databases/(default)/documents/users/${user.localId}`,
  { fields: { uid: str(user.localId), email: str(email), name: str("Test Boss"), role: str("super-admin") } }, "PATCH");
console.log("Test super admin ready:", email);
