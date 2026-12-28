import { expect, test } from "@playwright/test";
import { castle } from "../../src/content/castle/place.ts";
import { places } from "../../src/content/openPlaces.ts";
import { playStages, shot, startWith, type, watch } from "./helpers.ts";

const before = places.slice(0, places.indexOf(castle)).flatMap((p) => p.stages.map((s) => s.id));
const ids = castle.stages.map((s) => s.id);

// Three parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4]]) test(`stages ${from + 1} and ${to} of the castle`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 6 stages complete`)).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, castle, castle.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("400"); // two perfect stages of module 5
  await expect(page.locator(".counts")).toContainText("160");
  await page.waitForTimeout(1500);
  await shot(page, `castle-after-${to}`);
  check();
});

test("the last two stages of the castle, until the flags go up", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 4)], 0, 400);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, castle, castle.stages.slice(4));
  await expect(page.getByText("The flags are up and the great door is open.")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "castle-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "castle-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByRole("heading", { name: "Power Station: Processes" })).toBeVisible();
  await expect(page.locator(".world-clouds")).toHaveCount(2);
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Knight" }).click();
  await expect(page.getByRole("button", { name: "Buy for 400" })).toBeVisible();
  await shot(page, "shop-knight");
  check();
});

test("a closed door stays closed, and sudo opens it for one command", async ({ page }) => {
  await startWith(page, [...before, ...ids.slice(0, 4)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  const { learn, practice } = castle.stages[4];
  for (let n = 0; n < learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
  for (const step of practice!.steps) await type(page, step.command);
  await page.getByRole("button", { name: "Go to the task" }).click();
  await type(page, "cd kitchen");
  await expect(page.getByText("bash: cd: kitchen: Permission denied")).toBeVisible();
  await expect(page.locator(".scene-world")).toHaveAttribute("data-walking", "false");
  await type(page, "sudo ls kitchen");
  await expect(page.locator("pre", { hasText: "cake.txt" })).toBeVisible();
  await type(page, "ls -l");
  await shot(page, "castle-door");
});
