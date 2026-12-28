import { expect, test } from "@playwright/test";
import { village } from "../../src/content/village/place.ts";
import { workshop } from "../../src/content/workshop/place.ts";
import { playStages, shot, startWith, watch } from "./helpers.ts";

const villageDone = village.stages.map((s) => s.id);
const ids = workshop.stages.map((s) => s.id);

// Three parts that run at the same time
test("the workshop opens, and its first two stages", async ({ page }) => {
  const check = watch(page);
  await startWith(page, villageDone);
  await expect(page.getByText("0 of 7 stages complete")).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, workshop, workshop.stages.slice(0, 2));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("250");
  await expect(page.locator(".counts")).toContainText("100");
  check();
});

test("the third and fourth stages of the workshop", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...villageDone, ...ids.slice(0, 2)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, workshop, workshop.stages.slice(2, 4));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await shot(page, "workshop-half");
  check();
});

test("the last three stages of the workshop, until the clouds clear", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...villageDone, ...ids.slice(0, 4)]);
  await expect(page.getByText("4 of 7 stages complete")).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, workshop, workshop.stages.slice(4));
  await expect(page.getByText("The lamps are lit, the saw is turning")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "workshop-finished");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByRole("heading", { name: "Library: Reading and Searching" })).toBeVisible();
  await expect(page.locator(".world-clouds")).toHaveCount(5);
  await expect(page.getByText("0 of 7 stages complete")).toBeVisible(); // the library is open
  await page.waitForTimeout(900);
  await shot(page, "world-clearing");
  check();
});
