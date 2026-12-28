import { type Page, expect, test } from "@playwright/test";
import { navigationStages } from "../../src/content/navigation.ts";

const shots = process.env.SCREENSHOTS;
const plain = (text: string) => text.replaceAll("`", "");

async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png` });
}

async function start(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByRole("button", { name: "Enter the village" }).click();
}

async function type(page: Page, command: string) {
  await page.getByLabel("Command", { exact: true }).fill(command);
  await page.keyboard.press("Enter");
}

test("a new player finishes the village, and progress survives a refresh", async ({ page }) => {
  const problems: string[] = [];
  const outside: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("request", (r) => { if (!/^(http:\/\/localhost:4188|data:|blob:)/.test(r.url())) outside.push(r.url()); });

  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await shot(page, "01-start");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await shot(page, "02-create");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, "03-intro");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Let's go" }).click();

  for (const [i, stage] of navigationStages.entries()) {
    const begin = page.getByRole("button", { name: "Begin" });
    await expect(begin).toBeEnabled({ timeout: 15_000 });
    await expect(page.locator(".stage-card")).toContainText(stage.title);
    await page.waitForTimeout(300);
    await shot(page, `1${i}-map`);
    await begin.click();

    const lineCount = stage.learn.lines.length + 1;
    for (let n = 1; n < lineCount; n++) await page.getByRole("button", { name: "Next" }).click();
    await shot(page, `2${i}-learn`);
    await page.getByRole("button", { name: /Try it|Start the task/ }).click();

    if (stage.practice) {
      for (const step of stage.practice.steps) {
        await expect(page.locator(".speech")).toContainText(plain(step.instruction));
        await type(page, step.command);
      }
      await page.getByRole("button", { name: "Go to the task" }).click();
    }
    await expect(page.locator(".speech")).toContainText(plain(stage.task.description));
    for (const command of stage.task.solution) await type(page, command);
    await expect(page.getByText("Task complete")).toBeVisible();
    await expect(page.locator(".scene-world")).toHaveAttribute("data-walking", "false");
    await shot(page, `3${i}-task`);
    await page.getByRole("button", { name: /Go to the quiz|Finish/ }).click();

    for (const question of stage.quiz) {
      await expect(page.locator(".speech")).toContainText(plain(question.question));
      if (i === 0 && question.id === "q1") {
        await page.locator(".option", { hasText: "Your password" }).click();
        await expect(page.getByText("Try again.")).toBeVisible();
        await shot(page, "40-quiz-wrong");
      }
      const answer = plain(question.options[question.correctIndex]);
      await page.locator(".option").filter({ has: page.getByText(answer, { exact: true }) }).click();
      await page.getByRole("button", { name: "Continue" }).click();
    }
    await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
    await shot(page, `5${i}-result`);
    await page.getByRole("button", { name: "Back to the village" }).click();
  }

  // The world map opens after the final stage. One wrong answer: 10 points and 5 coins less than a perfect village
  await expect(page.getByText("The village is safe, Asha.")).toBeVisible();
  await expect(page.locator(".badge").first()).toContainText("Traveller");
  await expect.poll(() => page.locator(".world img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(480);
  await shot(page, "59-world");
  await expect(page.locator(".counts")).toContainText("590");
  await expect(page.locator(".counts")).toContainText("255");
  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
  await expect(page.locator(".counts")).toContainText("590");
  await expect(page.getByText("5 of 5 stages complete")).toBeVisible();
  await page.getByRole("button", { name: "Castle: Permissions" }).click();
  await expect(page.getByText("People cannot open the rooms they need.")).toBeVisible();
  await page.getByRole("button", { name: "Village", exact: true }).click();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Stages" }).click();
  await expect(page.getByText("Completed, 3 of 3 stars")).toHaveCount(4);
  await shot(page, "60-stages");
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await shot(page, "61-settings");
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(700);
  await shot(page, "62-night");

  expect(problems).toEqual([]);
  expect(outside).toEqual([]);
});

test("a stage can be reached and played with the keyboard only", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
  await page.getByRole("button", { name: "Start" }).press("Enter");
  await page.keyboard.type("Ravi");
  await page.keyboard.press("Enter");
  for (let i = 0; i < 3; i++) { await expect(page.locator(".map-dialogue .button").first()).toBeFocused(); await page.keyboard.press("Enter"); }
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
  await start(page);
  await page.getByRole("button", { name: "Skip" }).click();
  // Save three finished stages, so the fourth is open
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("shellwood");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const write = open.result.transaction("progress", "readwrite");
      for (const stageId of ["nav-pwd", "nav-ls", "nav-cd"]) write.objectStore("progress").put({ stageId, stars: 1, paidRewards: ["task"] });
      write.oncomplete = () => resolve();
    };
  }));
  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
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
