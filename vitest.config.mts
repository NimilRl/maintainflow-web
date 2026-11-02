import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    environmentMatchGlobs: [
      // Files that need DOM APIs use the jsdom environment
      ["**/__tests__/**/*.dom.test.{ts,tsx}", "jsdom"],
    ],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- environmentMatchGlobs is missing from the typed config
  } as any,
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});
