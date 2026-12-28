import { expect, test } from "@playwright/test";
import { library } from "../../src/content/library/place.ts";
import { village } from "../../src/content/village/place.ts";
import { workshop } from "../../src/content/workshop/place.ts";
import { playStages, shot, startWith, type, watch } from "./helpers.ts";

const before = [...village.stages, ...workshop.stages].map((s) => s.id);
const ids = library.stages.map((s) => s.id);

// Three parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4]]) test(`stages ${from + 1} and ${to} of the library`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 8 stages complete`)).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, library, library.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("300"); // two perfect stages of module 3
  await expect(page.locator(".counts")).toContainText("120");
  check();
});

test("the last three stages of the library, until the great lamp burns", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 5)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, library, library.stages.slice(5));
  await expect(page.getByText("The great lamp is burning again")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "library-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "library-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByRole("heading", { name: "Factory: Pipes and Text" })).toBeVisible();
  await expect(page.locator(".world-clouds")).toHaveCount(4);
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Librarian" }).click();
  await expect(page.getByText("This costs 300 coins. You need 30 more.")).toBeVisible();
  await shot(page, "shop-librarian");
  check();
});

test("stage 5 of the library", async ({ page }) => {
  await startWith(page, [...before, ...ids.slice(0, 4)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, library, library.stages.slice(4, 5));
});

test("a long manual page can be read from its start", async ({ page }) => {
  await startWith(page, [...before, ...ids.slice(0, 6)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  const { learn, practice } = library.stages[6];
  for (let n = 0; n < learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
  for (const step of practice!.steps) await type(page, step.command);
  await page.getByRole("button", { name: "Go to the task" }).click();
  await type(page, "man grep");
  await expect(page.getByLabel("Command", { exact: true })).toBeInViewport();
  await shot(page, "library-man");
  await page.getByText("man grep", { exact: false }).last().scrollIntoViewIfNeeded();
  await expect(page.getByText("print lines that match patterns")).toBeVisible();
});
