import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
    // The first run downloads a MongoDB binary for the API tests.
    test: { include: ["tests/**/*.test.{ts,js}"], hookTimeout: 300_000 },
});
