import { expect, test } from "@playwright/test";
import { village } from "../../src/content/village/place.ts";
import { shot, startWith, watch } from "./helpers.ts";

const villageDone = village.stages.map((s) => s.id);

test("it can rain on the map, by day and by night, but not in a stage", async ({ page }) => {
  const check = watch(page);
  await startWith(page, villageDone);
  await page.goto("/?rain=1");
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.locator(".map-canvas")).toHaveAttribute("data-raining", "true");
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await shot(page, "rain-day");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "rain-night");
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page.locator(".scene")).toBeVisible();
  await expect(page.locator("canvas:not(.place-picture)")).toHaveCount(0);
  await page.getByRole("button", { name: "Back to map" }).click();
  await expect(page.locator(".map-canvas")).toHaveAttribute("data-raining", "true"); // the same visit
  check();
});

test("reduced motion keeps the weather dry", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startWith(page, villageDone);
  await page.goto("/?rain=1");
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.locator(".map-canvas")).toHaveAttribute("data-raining", "false");
});
