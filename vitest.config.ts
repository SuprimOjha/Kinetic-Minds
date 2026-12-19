import { defineConfig } from "vitest/config";
import path from "node:path";

// Mirror the "@" path alias that tsconfig/Next.js provide so tests can import
// modules that themselves use "@/" imports.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
  test: {
    environment: "node",
  },
});
