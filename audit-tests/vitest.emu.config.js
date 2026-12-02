import { defineConfig } from "vitest/config";
export default defineConfig({
  esbuild: { jsx: "automatic", loader: "jsx", include: /\.(jsx|js)$/, exclude: [] },
  test: { testTimeout: 120000, hookTimeout: 120000, fileParallelism: false, include: ["fixes/**/*.emu.test.{js,jsx}"], setupFiles: ["./fixes/emuSetup.js"] },
});
