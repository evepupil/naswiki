import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "apps/site/src"),
    },
  },
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/cli/src/**/*.test.ts", "apps/site/src/**/*.test.ts"],
    exclude: ["**/node_modules/**"],
    environment: "node",
  },
});
