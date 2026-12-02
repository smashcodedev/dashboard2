// Emulator tests run "as" a signed-in person, because every stock change writes a history line with who did it.
import { vi } from "vitest";
vi.mock("../../src/firebase/firebase.js", async (orig) => {
  const m = await orig();
  return { ...m, auth: { currentUser: { uid: "u1", email: "ali@test.com" } } };
});
