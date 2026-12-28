import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    // just-bash imports node:zlib, which browsers do not have. This file does the same work for gzip and gunzip.
    alias: { "node:zlib": fileURLToPath(new URL("./src/shell/zlib.ts", import.meta.url)) },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
