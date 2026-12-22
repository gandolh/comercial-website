import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "**/dist/**"],
    // Test apps and databases are built inside tests and hooks, which outlasts the 5 s default on a busy machine.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
