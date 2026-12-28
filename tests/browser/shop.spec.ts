import { type Page, expect, test } from "@playwright/test";
import { village } from "../../src/content/village/place.ts";
import { workshop } from "../../src/content/workshop/place.ts";
import { shot, startWith, watch } from "./helpers.ts";

const villageDone = village.stages.map((s) => s.id);
const item = (page: Page, name: string) => page.locator(".shop-item", { hasText: name });

test("a player buys an outfit once, and still wears it after a refresh", async ({ page }) => {
  const check = watch(page);
  await startWith(page, villageDone, 600, 260);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await item(page, "Carpenter").click();
  await expect(page.getByText("On sale for 250 coins after you finish the Workshop.")).toBeVisible();
  await item(page, "Ninja").click();
  await shot(page, "shop");
  await page.getByRole("button", { name: "Buy for 150" }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.locator(".counts")).toContainText("260");
  await page.getByRole("button", { name: "Buy for 150" }).click();
  await expect(page.getByText("Buy Ninja for 150 coins?")).toBeVisible();
  await page.getByRole("button", { name: "Buy", exact: true }).dblclick();
  await expect(page.getByText("You are wearing this.")).toBeVisible();
  await expect(page.locator(".counts")).toContainText("110");
  await item(page, "Ship Captain").click();
  await expect(page.getByText("This costs 200 coins. You need 90 more.")).toBeVisible();
  await item(page, "Long dark hair").click();
  await page.getByRole("button", { name: "Wear", exact: true }).click();
  await expect(item(page, "Long dark hair")).toContainText("Wearing");
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "map-ninja");

  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await expect(page.locator(".counts")).toContainText("110");
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await expect(item(page, "Ninja")).toContainText("Wearing");
  await expect(item(page, "Long dark hair")).toContainText("Wearing");
  await expect(item(page, "Traveller Clothes")).toContainText("Owned");
  check();
});

test("the carpenter outfit is on sale after the workshop", async ({ page }) => {
  await startWith(page, [...villageDone, ...workshop.stages.map((s) => s.id)], 1600, 685);
  await expect(page.locator(".badge").first()).toContainText("Level 7 · Explorer");
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await item(page, "Carpenter").click();
  await page.getByRole("button", { name: "Buy for 250" }).click();
  await page.getByRole("button", { name: "Buy", exact: true }).click();
  await expect(page.locator(".counts")).toContainText("435");
  await shot(page, "shop-carpenter");
});

test("two open tabs cannot buy the same item twice", async ({ page, context }) => {
  await startWith(page, villageDone, 600, 260);
  const second = await context.newPage();
  await second.goto("/");
  await second.getByRole("button", { name: "Continue as Asha" }).click();
  for (const tab of [page, second]) {
    await tab.getByRole("button", { name: "Shop", exact: true }).click();
    await item(tab, "Forest Ranger").click();
    await tab.getByRole("button", { name: "Buy for 100" }).click();
  }
  for (const tab of [page, second]) {
    await tab.bringToFront();
    await tab.getByRole("button", { name: "Buy", exact: true }).click();
    await expect(tab.locator(".counts")).toContainText("160");
    await expect(item(tab, "Forest Ranger")).toContainText("Wearing");
  }
});

test("a save from the first version keeps everything", async ({ page }) => {
  await page.goto("/images/coin.png");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("shellwood", 10); // Dexie counts version 1 as 10
    open.onerror = () => reject(open.error);
    open.onupgradeneeded = () => {
      const player = open.result.createObjectStore("player", { keyPath: "id" }), progress = open.result.createObjectStore("progress", { keyPath: "stageId" });
      player.put({ id: "player", name: "Ravi", characterId: "explorer-2", points: 300, coins: 120, musicVolume: 0.1, effectsVolume: 0.2, muted: true, timeOfDay: "night" });
      for (const stageId of ["nav-pwd", "nav-ls", "nav-cd"]) progress.put({ stageId, stars: 3, paidRewards: ["task"] });
    };
    open.onsuccess = () => { open.result.close(); resolve(); };
  }));
  await page.goto("/");
  await page.getByRole("button", { name: "Continue as Ravi" }).click();
  await expect(page.locator(".counts")).toContainText("120");
  await expect(page.getByText("3 of 5 stages complete")).toBeVisible();
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await expect(item(page, "Traveller Clothes")).toContainText("Wearing");
  await expect(item(page, "Long dark hair")).toContainText("Wearing");
});
