import { expect, test } from "@playwright/test";
import { introduction } from "../../src/content/game.ts";
import { story } from "../../src/content/story.ts";
import { village } from "../../src/content/village/place.ts";
import { playStages, shot, start, startWith, type, watch } from "./helpers.ts";

test("a new player starts the village, and progress survives a refresh", async ({ page }) => {
  const check = watch(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await shot(page, "01-start");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await shot(page, "02-create");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await page.getByRole("button", { name: "Skip story" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Let's go" }).click();
  await playStages(page, village, village.stages.slice(0, 3), "Your password");
  await expect(page.locator(".counts")).toContainText("290");
  await expect(page.locator(".counts")).toContainText("115");
  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await expect(page.getByText("3 of 5 stages complete")).toBeVisible();
  await expect(page.locator(".counts")).toContainText("290");
  check();
});

// Continues with the points and coins that the first test ended with
test("a player finishes the village, and the workshop opens", async ({ page }) => {
  const check = watch(page);
  await startWith(page, village.stages.slice(0, 3).map((s) => s.id), 290, 115);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, village, village.stages.slice(3));

  // One wrong answer: 10 points and 5 coins less than a perfect village
  await expect(page.getByText("The village is safe, Asha.")).toBeVisible();
  await expect(page.locator(".badge").first()).toContainText("Traveller");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.getByText("0 of 7 stages complete")).toBeVisible();
  await expect.poll(() => page.locator(".world-picture").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(480);
  await expect(page.locator(".counts")).toContainText("590");
  await expect(page.locator(".counts")).toContainText("255");
  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await expect(page.locator(".counts")).toContainText("590");
  await page.getByRole("button", { name: "Village: Navigation" }).click();
  await expect(page.getByText("5 of 5 stages complete")).toBeVisible();
  await page.getByRole("button", { name: "Castle: Permissions" }).click();
  await expect(page.getByText("People cannot open the rooms they need.")).toBeVisible();
  await page.getByRole("button", { name: "Village: Navigation" }).click();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Stages" }).click();
  await expect(page.getByText("Completed, 3 of 3 stars")).toHaveCount(2);
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(500);
  await shot(page, "village-night");
  check();
});

test("a stage can be reached and played with the keyboard only", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await page.getByRole("button", { name: "Start" }).press("Enter");
  await page.keyboard.type("Ravi");
  await page.keyboard.press("Enter");
  await expect(page.locator(".story")).toBeVisible();
  for (let i = 0; i < story.length + introduction.length; i++) { await expect(page.locator(".map-dialogue .button").first()).toBeFocused(); await page.keyboard.press("Enter"); }
  await page.getByRole("button", { name: "Stages" }).press("Enter");
  await page.getByRole("button", { name: /Where am I/ }).press("Enter");
  await expect(page.locator(".speech .button").first()).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  await expect(page.getByLabel("Command", { exact: true })).toBeFocused();
  await page.keyboard.type("pwd");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Go to the task" })).toBeFocused();
});

test("cd walks the character to the directory's place", async ({ page }) => {
  await startWith(page, ["nav-pwd", "nav-ls", "nav-cd"]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Stages" }).click();
  await page.getByRole("button", { name: /The way back/ }).click();
  for (let n = 0; n < 4; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();

  const scene = page.locator(".scene-world");
  const arrivesAt = async (label: string) => {
    await expect(scene).toHaveAttribute("data-place", label);
    await expect(scene).toHaveAttribute("data-walking", "false", { timeout: 6000 });
  };
  await arrivesAt("market");
  await type(page, "cd ..");
  await expect(scene).toHaveAttribute("data-walking", "true");
  await page.waitForTimeout(700);
  await shot(page, "70-walking");
  await arrivesAt("village");
  await shot(page, "71-arrived");
  await type(page, "cd well");
  await arrivesAt("well");
  await shot(page, "72-well");
  await type(page, "cd nowhere");
  await arrivesAt("well");
  await type(page, "cd");
  await arrivesAt("~");
  await type(page, "cd /");
  await arrivesAt("/");

  await type(page, "sleep 30");
  await expect(page.getByRole("button", { name: /Stop/ })).toBeVisible();
  await page.keyboard.press("Control+c");
  await expect(page.getByRole("log")).toContainText("^C");
  await expect(page.getByRole("button", { name: /Stop/ })).toBeHidden();
  await type(page, "echo ready");
  await expect(page.getByRole("log").locator("pre").last()).toHaveText("ready\n");
  // A slow command that is not a program of its own, such as a loop
  await type(page, "for i in 1 2 3; do sleep 9; done");
  await expect(page.getByRole("button", { name: /Stop/ })).toBeVisible();
  await page.keyboard.press("Control+c");
  await expect(page.getByText("Command stopped.")).toBeVisible();
  await page.getByRole("button", { name: "Reset files" }).click();
  await arrivesAt("market");
});

test("opening and closing the map many times works", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await start(page);
  await page.getByRole("button", { name: "Skip" }).click();
  for (let i = 0; i < 20; i++) {
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.getByRole("button", { name: "Stages" }).click();
    await page.getByRole("button", { name: /Where am I/ }).click();
    await page.getByRole("button", { name: "Back to map" }).click();
  }
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(problems.filter((p) => /context|lost|leak|error/i.test(p))).toEqual([]);
});
