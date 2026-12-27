import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    // Każdy plik testów bazy stawia własny Postgres, co na wolnym komputerze chwilę trwa.
    hookTimeout: 60_000,
    testTimeout: 15_000,
  },
});
