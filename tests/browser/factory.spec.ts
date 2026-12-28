import { expect, test } from "@playwright/test";
import { factory } from "../../src/content/factory/place.ts";
import { library } from "../../src/content/library/place.ts";
import { village } from "../../src/content/village/place.ts";
import { workshop } from "../../src/content/workshop/place.ts";
import { playStages, shot, startWith, type, watch } from "./helpers.ts";

const before = [village, workshop, library].flatMap((p) => p.stages.map((s) => s.id));
const ids = factory.stages.map((s) => s.id);

// Four parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4], [4, 6]]) test(`stages ${from + 1} and ${to} of the factory`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 9 stages complete`)).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, factory, factory.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("350"); // two perfect stages of module 4
  await expect(page.locator(".counts")).toContainText("140");
  check();
});

test("the last three stages of the factory, until the train is ready", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 6)], 0, 400);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, factory, factory.stages.slice(6));
  await expect(page.getByText("The Moon festival is saved!")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "factory-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "factory-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByRole("heading", { name: "Castle: Permissions" })).toBeVisible();
  await expect(page.locator(".world-clouds")).toHaveCount(4);
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Engineer" }).click();
  await expect(page.getByRole("button", { name: "Buy for 350" })).toBeVisible();
  await shot(page, "shop-engineer");
  check();
});

test("the arrow and pipe keys type into the terminal", async ({ page }) => {
  await startWith(page, before);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  for (let n = 0; n < factory.stages[0].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
  const input = page.getByLabel("Command", { exact: true });
  const keys = page.getByRole("button", { name: ">", exact: true });
  if (await keys.isVisible()) { // small screens only
    await input.fill("echo Plums ");
    await keys.click();
    await page.keyboard.type(" plums.txt");
    await expect(input).toHaveValue("echo Plums > plums.txt");
    // In the middle of a line, with the next letters typed at once
    await input.evaluate((field: HTMLInputElement) => field.setSelectionRange(4, 4));
    await page.getByRole("button", { name: "-", exact: true }).click();
    await page.keyboard.type("nab");
    await expect(input).toHaveValue("echo-nab Plums > plums.txt");
    await input.fill("echo Plums > plums.txt");
    const box = (await keys.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.keyboard.press("Enter");
  } else await type(page, "echo Plums > plums.txt");
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await shot(page, "factory-keys");
});
