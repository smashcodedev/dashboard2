import { defineConfig, configDefaults } from "vitest/config";
// Normal run: pure and jsdom tests. Emulator tests are named *.emu.test.* and run with vitest.emu.config.js (npm run test:fixes:emu).
export default defineConfig({
  esbuild: { jsx: "automatic", loader: "jsx", include: /\.(jsx|js)$/, exclude: [] },
  test: { testTimeout: 120000, hookTimeout: 120000, fileParallelism: false, exclude: [...configDefaults.exclude, "**/*.emu.test.*", "**/*.rules.test.*"] },
});
