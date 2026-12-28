import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Plugin } from "vite";
import { StartScreen } from "../../src/screens/StartScreen.tsx";
import { headTags, homePage, icons, sitePages } from "./pages.ts";

/** Lists every file of the finished build in the service worker. */
export function writeServiceWorker(dist: string, template: string): void {
  const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(dist.length + 1).replaceAll("\\", "/"))
    .filter((path) => !/^(sw\.js|robots\.txt|sitemap\.xml|manifest\.webmanifest)$|(^|\/)\./.test(path) && !/^app\/(social|screen)/.test(path)).sort();
  const list = files.map((path) => [path, createHash("sha256").update(readFileSync(join(dist, path))).digest("hex").slice(0, 10)]);
  writeFileSync(join(dist, "sw.js"), template.replace("/* FILES */", JSON.stringify(list)));
}

const wanted = [["Atkinson Hyperlegible", 400, "atkinson-hyperlegible-latin-400"], ["Atkinson Hyperlegible", 700, "atkinson-hyperlegible-latin-700"], ["IBM Plex Mono", 400, "ibm-plex-mono-latin-400"], ["IBM Plex Mono", 600, "ibm-plex-mono-latin-600"], ["Pixelify Sans", 600, "pixelify-sans-latin-600"]] as const;

/** Adds what search engines and phones need. `siteUrl` is the public address of the game. */
export function sitePlugin(root: string, siteUrl: string | null): Plugin[] {
  const address = siteUrl && (siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`);
  let dist = "";
  return [
    {
      name: "shellwood-head",
      transformIndexHtml: {
        order: "post",
        handler(html, { bundle }) {
          const names = Object.keys(bundle ?? {});
          const fonts = names.filter((n) => /(pixelify-sans-latin-600|atkinson-hyperlegible-latin-400).*woff2$/.test(n)).map((n) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./${n}" />`);
          const head = [headTags(homePage(address), address), icons("./"), ...fonts, `<link rel="preload" as="image" href="./images/village-scene.png" />`].join("\n    ");
          // The start screen is already in the page, so it is there before the game has loaded
          const start = bundle ? renderToStaticMarkup(createElement(StartScreen, { ready: false, playerName: null, onStart() {}, onStory() {} })) : "";
          return html.replace("<!-- HEAD -->", () => head).replace("<!-- START -->", () => start);
        },
      },
    },
    {
      name: "shellwood-pages-dev",
      apply: "serve",
      configureServer(server) {
        const pages = sitePages(address);
        server.middlewares.use((request, response, next) => {
          const path = (request.url ?? "").split("?")[0].slice(1), file = path.startsWith("learn/") && path.endsWith("/") ? `${path}index.html` : path;
          if (!pages[file] || file === "index.html") return next();
          response.setHeader("Content-Type", file.endsWith(".html") ? "text/html" : file.endsWith(".webmanifest") ? "application/manifest+json" : "text/plain");
          response.end(pages[file]);
        });
      },
    },
    {
      name: "shellwood-pages",
      apply: "build",
      configResolved(config) { dist = resolve(config.root, config.build.outDir); },
      generateBundle(_, bundle) {
        const names = Object.keys(bundle);
        const fonts = wanted.map(([family, weight, start]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(/${names.find((n) => n.includes(start) && n.endsWith(".woff2"))}) format("woff2")}`).join("");
        for (const [fileName, source] of Object.entries(sitePages(address, fonts))) {
          // The game may live in a subdirectory, so every address is written from the page itself
          const base = "../".repeat(fileName.split("/").length - 1) || "./";
          this.emitFile({ type: "asset", fileName, source: source.replaceAll("url(/assets/", `url(${base}assets/`) });
        }
        if (!address) this.warn("SITE_URL is not set, so the pages have no canonical address, no sitemap and no sharing picture. See README.md.");
      },
      closeBundle: { order: "post", sequential: true, handler() { writeServiceWorker(dist, readFileSync(join(root, "tools/site/sw.js"), "utf8")); } },
    },
  ];
}
