import { expect, test } from "@playwright/test";
import { guides, site } from "../../src/content/site.ts";
import { shot, watch } from "./helpers.ts";

test("the start page has its text before the game loads", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
  await page.goto("/");
  await expect(page).toHaveTitle(site.title);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shellwood");
  await expect(page.getByRole("heading", { name: "What is Shellwood?" })).toBeAttached();
  await expect(page.locator(".start-about li a")).toHaveCount(guides.length);
  await page.context().close();
});

test("a new player can read about the game, and a lesson leads back to it", async ({ page }) => {
  const check = watch(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await shot(page, "start");
  await page.getByRole("link", { name: "What will I learn?" }).click();
  await expect(page.getByRole("heading", { name: "What is Shellwood?" })).toBeInViewport();
  await shot(page, "start-about");
  await page.getByRole("link", { name: "Permissions" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(guides[4].title);
  await shot(page, "guide");
  await page.locator("#cas-number").scrollIntoViewIfNeeded();
  await shot(page, "guide-lesson");
  await page.getByRole("link", { name: "Play Shellwood for free" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  check();
});

test("every lesson fits, links to real pages and shows its pictures", async ({ page }) => {
  const check = watch(page);
  const broken = new Set<string>(), links = new Set<string>();
  page.on("response", (r) => { if (r.status() >= 400) broken.add(r.url()); });
  for (const path of ["learn/", ...guides.map((g) => `learn/${g.slug}/`)]) {
    await page.goto(`/${path}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const found = await page.evaluate(() => ({
      links: [...document.links].map((a) => a.href.split("#")[0]),
      lost: [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].filter((a) => !document.getElementById(a.hash.slice(1))).map((a) => a.hash),
    }));
    expect(found.lost).toEqual([]);
    for (const link of found.links) links.add(link);
    if (path === "learn/") await shot(page, "guides");
  }
  expect(links.size).toBe(guides.length + 2);
  for (const link of links) expect((await page.request.get(link)).url(), link).toBe(link);
  expect([...broken]).toEqual([]);
  check();
});
