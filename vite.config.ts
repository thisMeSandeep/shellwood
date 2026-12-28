import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { sitePlugin } from "./tools/site/plugin.ts";

const root = fileURLToPath(new URL(".", import.meta.url));

// SITE_URL is the public address of the game. Set it before the build, or in a file with the name ".env".
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), ...sitePlugin(root, loadEnv(mode, root, "SITE_").SITE_URL || null)],
  resolve: {
    // just-bash imports node:zlib, which browsers do not have. This file does the same work for gzip and gunzip.
    alias: { "node:zlib": fileURLToPath(new URL("./src/shell/zlib.ts", import.meta.url)) },
  },
  test: { include: ["tests/unit/**/*.test.ts"] },
}));
