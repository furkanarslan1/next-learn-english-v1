import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts", "supabase/tests/**/*.test.ts"],
    // Database tests load every migration into an in-memory Postgres.
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
