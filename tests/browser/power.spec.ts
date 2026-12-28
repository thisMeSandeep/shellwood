import { type Page, expect, test } from "@playwright/test";
import { places } from "../../src/content/openPlaces.ts";
import { power } from "../../src/content/power/place.ts";
import { playStages, pressKey, shot, startWith, type, watch } from "./helpers.ts";

const before = places.slice(0, places.indexOf(power)).flatMap((p) => p.stages.map((s) => s.id));
const ids = power.stages.map((s) => s.id);

/** Opens the practice of a stage. */
async function practise(page: Page, index: number) {
  await startWith(page, [...before, ...ids.slice(0, index)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  for (let n = 0; n < power.stages[index].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
}

// Three parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4], [4, 6]]) test(`stages ${from + 1} and ${to} of the power station`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 8 stages complete`)).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, power, power.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("450"); // two perfect stages of module 6
  await expect(page.locator(".counts")).toContainText("180");
  await page.waitForTimeout(1500);
  await shot(page, `power-after-${to}`);
  check();
});

test("the last two stages of the power station, until the lights are steady", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 6)], 0, 400);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, power, power.stages.slice(6));
  await expect(page.getByText("Every lamp on the island is steady again")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "power-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "power-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByRole("heading", { name: "Harbour: Networking" })).toBeVisible();
  await expect(page.locator(".world-clouds")).toHaveCount(1);
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Inventor" }).click();
  await expect(page.getByRole("button", { name: "Buy for 450" })).toBeVisible();
  await shot(page, "shop-inventor");
  check();
});

test("a running program prints live, and top draws its numbers again", async ({ page }) => {
  await practise(page, 2);
  await type(page, "./fan.sh");
  const output = page.getByRole("log");
  await expect(output.locator("pre")).toContainText(/(Whoosh![^!]*){3}/);
  await expect(page.locator("label.prompt")).toHaveCount(0); // no prompt while the fan is in front
  await shot(page, "power-live");
  await pressKey(page, "Ctrl+C");
  await expect(output).toContainText("^C");
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  await type(page, "top");
  const screen = output.locator("pre").last();
  await expect(screen).toContainText("water-pump");
  const first = await screen.textContent();
  await expect(screen).not.toHaveText(first!, { timeout: 5000 });
  await shot(page, "power-top");
  await pressKey(page, "q");
  await type(page, "pwd");
  await expect(output).toContainText("/home/player/power/tests");
});

test("background programs speak between commands, and a reset ends them", async ({ page }) => {
  await practise(page, 3);
  const output = page.getByRole("log");
  await type(page, "sleep 2 &");
  await expect(output).toContainText("[1] 647");
  await type(page, "./test-mill.sh &");
  await expect(output).toContainText("The small test mill is turning.", { timeout: 4000 });
  await page.waitForTimeout(1200);
  await page.getByLabel("Command", { exact: true }).press("Enter"); // an empty line also brings the news
  await expect(output).toContainText("[1]-  Done");
  await shot(page, "power-background");
  await page.getByRole("button", { name: "Reset files" }).click();
  await type(page, "jobs; echo nothing");
  await expect(output).toContainText("nothing");
  await expect(output).not.toContainText("test-mill");
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  // Reset while a program is in front
  await type(page, "./test-mill.sh");
  await expect(page.getByRole("button", { name: "Pause (Ctrl+Z)" })).toBeVisible();
  await page.getByRole("button", { name: "Reset files" }).click();
  await type(page, "./test-mill.sh &");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
});
