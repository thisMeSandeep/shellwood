import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    // just-bash imports node:zlib, which browsers do not have. The game never compresses anything.
    alias: { "node:zlib": fileURLToPath(new URL("./src/shell/zlibStub.ts", import.meta.url)) },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
