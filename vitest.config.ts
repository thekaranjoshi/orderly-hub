import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: { jsx: "automatic" },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // Fixed values, so a local .env file cannot change what the tests check.
    env: { VITE_AUTH_MODE: "demo", VITE_REQUIRE_OTP: "true" },
    // The database tests start Postgres and run setup.sql first.
    hookTimeout: 60_000,
  },
});
