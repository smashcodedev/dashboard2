import { defineConfig } from "vitest/config";
// Security rules tests load firestore.rules into the emulator, so they run on their own (npm run test:rules).
export default defineConfig({
  test: { testTimeout: 120000, hookTimeout: 120000, fileParallelism: false, include: ["fixes/**/*.rules.test.js"] },
});
