import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { type PreviewServer, preview } from "vite";
import { guides } from "../../src/content/site.ts";
import { writeServiceWorker } from "../../tools/site/plugin.ts";
import { places } from "../../src/content/openPlaces.ts";
import { playStage, start } from "./helpers.ts";

// Its own copy of the game and its own server, so a test can change files and turn the server off
const template = readFileSync("tools/site/sw.js", "utf8");
let dist = "", server: PreviewServer, address = "";
test.use({ serviceWorkers: "allow" });
test.beforeEach(async () => {
  dist = mkdtempSync(join(tmpdir(), "shellwood-"));
  cpSync("dist", dist, { recursive: true });
  server = await preview({ configFile: false, logLevel: "silent", appType: "mpa", build: { outDir: dist }, preview: { port: 0, host: "localhost" } });
  address = server.resolvedUrls!.local[0];
});
test.afterEach(async () => { await close(); rmSync(dist, { recursive: true }); });
const close = async () => { server.httpServer.close(); (server.httpServer as import("node:http").Server).closeAllConnections(); };
const ready = (page: Page) => page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true })); });

test("the game and its lessons work without a connection", async ({ page }) => {
  await page.goto(address);
  await ready(page);
  await close();
  await expect(fetch(address)).rejects.toThrow(); // the server is really gone
  await start(page, "Asha", `${address}?rain=0`);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  await playStage(page, places[0].stages[0], "offline");
  await page.goto(`${address}learn/${guides[3].slug}/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(guides[3].title);
});

test("a new version waits for the player, and downloads only what changed", async ({ page }) => {
  await page.goto(address);
  await ready(page);
  await expect(page.getByRole("button", { name: "Load the new version" })).toHaveCount(0);
  writeFileSync(join(dist, "index.html"), readFileSync(join(dist, "index.html"), "utf8").replace(/<title>.*<\/title>/, "<title>New version</title>"));
  writeServiceWorker(dist, template);
  const asked: string[] = [];
  page.context().on("request", (r) => { if (r.serviceWorker()) asked.push(new URL(r.url()).pathname); });
  await page.reload();
  await expect(page).not.toHaveTitle("New version");
  await page.getByRole("button", { name: "Load the new version" }).click();
  await expect(page).toHaveTitle("New version");
  await expect(page.getByRole("button", { name: "Load the new version" })).toHaveCount(0);
  expect(asked.filter((path) => /\.(png|js|mp3)$/.test(path) && path !== "/sw.js")).toEqual([]);
});

test("the browser can install the game", async ({ page }) => {
  await page.goto(address);
  const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>("link[rel=manifest]")!.href)).json());
  expect(manifest).toMatchObject({ short_name: "Shellwood", display: "standalone", start_url: "./" });
  // Every picture has the size that the manifest promises
  const sizes = await page.evaluate((all: { src: string; sizes: string }[]) => Promise.all(all.map(async ({ src }) => { const i = new Image(); i.src = `./${src}`; await i.decode(); return `${i.naturalWidth}x${i.naturalHeight}`; })), [...manifest.icons, ...manifest.screenshots]);
  expect(sizes).toEqual([...manifest.icons, ...manifest.screenshots].map((i: { sizes: string }) => i.sizes));
  // The button appears only when the browser offers the installation
  const button = page.getByRole("button", { name: "Install the game" });
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await page.evaluate(() => { const event = new Event("beforeinstallprompt", { cancelable: true }); Object.assign(event, { prompt: async () => { document.title = "asked"; } }); window.dispatchEvent(event); });
  await button.click();
  await expect(page).toHaveTitle("asked");
  await expect(button).toHaveCount(0);
  // After that, the sounds are stored too
  await ready(page);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  const sounds = () => page.evaluate(async () => { const cache = await caches.open((await caches.keys())[0]); return (await cache.keys()).filter((r) => r.url.includes(".mp3")).length; });
  await expect.poll(sounds).toBe(readdirSync("public/sounds").length);
});
