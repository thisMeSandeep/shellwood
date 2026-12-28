import { type Page, expect, test } from "@playwright/test";
import type { Place } from "../../src/content/placeTypes.ts";
import type { Stage } from "../../src/content/types.ts";

const shots = process.env.SCREENSHOTS;
export const plain = (text: string) => text.replaceAll("`", "");

export async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png` });
}

export async function start(page: Page, name = "Asha", address = "/") {
  await page.goto(address);
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Enter the village" }).click();
  await page.getByRole("button", { name: "Skip story" }).click();
}

/** Starts a game that already has finished stages, points and coins. Ends on the world map. */
export async function startWith(page: Page, stageIds: string[], points = 0, coins = 0) {
  await start(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await page.evaluate(({ stageIds, points, coins }) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("shellwood");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const write = open.result.transaction(["player", "progress"], "readwrite");
      const players = write.objectStore("player");
      const read = players.get("player");
      read.onsuccess = () => players.put({ ...read.result, points, coins, timeOfDay: "day" });
      for (const stageId of stageIds) write.objectStore("progress").put({ stageId, stars: 1, paidRewards: ["task"] });
      write.oncomplete = () => { open.result.close(); resolve(); };
      write.onerror = () => reject(write.error);
    };
  }), { stageIds, points, coins });
  await page.reload();
  await page.getByRole("button", { name: "Continue as Asha" }).click();
}

export async function type(page: Page, command: string) {
  await page.getByLabel("Command", { exact: true }).fill(command);
  await page.keyboard.press("Enter");
}

const buttons: Record<string, string> = { "Ctrl+C": "Stop (Ctrl+C)", "Ctrl+Z": "Pause (Ctrl+Z)", "Ctrl+X": "Leave (Ctrl+X)", q: "Leave (q)" };
/** Presses a key for the program that runs now. The phone has buttons for these keys. */
export async function pressKey(page: Page, key: string) {
  const button = page.getByRole("button", { name: buttons[key], exact: true });
  await expect(button).toBeVisible();
  if (test.info().project.name === "phone") await button.click();
  else await page.keyboard.press(key.replace("Ctrl", "Control").replace(/[CZX]$/, (letter) => letter.toLowerCase()));
  await expect(button).toBeHidden();
}

/** Writes a text in nano, saves it and leaves. The phone uses the buttons. */
export async function writeInNano(page: Page, text: string) {
  await page.getByLabel("Text of the file").fill(text);
  for (const [key, label] of [["Control+o", "Save (Ctrl+O)"], ["Enter", "Yes (Enter)"], ["Control+x", "Leave (Ctrl+X)"]]) {
    const button = page.getByRole("button", { name: label, exact: true });
    await expect(button).toBeVisible();
    if (test.info().project.name === "phone") await button.click();
    else await page.keyboard.press(key);
  }
  await expect(page.getByLabel("Text of the file")).toBeHidden();
}

/** Plays one open stage from its first line to its result. */
export async function playStage(page: Page, stage: Stage, label: string, wrongFirst?: string) {
  for (let n = 0; n < stage.learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await shot(page, `${label}-learn`);
  await page.getByRole("button", { name: /Try it|Start the task/ }).click();
  if (stage.practice) {
    for (const step of stage.practice.steps) {
      await expect(page.locator(".speech")).toContainText(plain(step.instruction));
      await type(page, step.command);
      if (step.edit !== undefined) await writeInNano(page, step.edit);
      else if (step.key) await pressKey(page, step.key);
    }
    await page.getByRole("button", { name: "Go to the task" }).click();
  }
  await expect(page.locator(".speech")).toContainText(plain(stage.task.description));
  for (const command of stage.task.solution) {
    if (typeof command !== "string") { await shot(page, `${label}-running`); await writeInNano(page, command.edit); continue; }
    if (buttons[command]) { await shot(page, `${label}-running`); await pressKey(page, command); continue; }
    await type(page, command);
    if (!(await page.locator(".full-screen").isVisible())) await expect(page.locator(".typed", { hasText: command }).last()).toBeVisible();
  }
  await expect(page.getByText("Task complete")).toBeVisible();
  await expect(page.locator(".speech")).not.toContainText("{");
  await expect(page.locator(".scene-world")).toHaveAttribute("data-walking", "false");
  await shot(page, `${label}-task`);
  await page.getByRole("button", { name: /Go to the quiz|Finish/ }).click();
  for (const question of stage.quiz) {
    await expect(page.locator(".speech")).toContainText(plain(question.question));
    if (wrongFirst && question === stage.quiz[0]) {
      await page.locator(".option", { hasText: wrongFirst }).click();
      await expect(page.getByText("Try again.")).toBeVisible();
      await shot(page, `${label}-quiz-wrong`);
    }
    const answer = plain(question.options[question.correctIndex]);
    await page.locator(".option").filter({ has: page.getByText(answer, { exact: true }) }).click();
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
  await shot(page, `${label}-result`);
  await page.getByRole("button", { name: "Back to the map" }).click();
}

/** Plays a range of stages of a place, starting on its map. */
export async function playStages(page: Page, place: Place, stages: Stage[], wrongFirst?: string) {
  for (const stage of stages) {
    const begin = page.getByRole("button", { name: "Begin" });
    await expect(begin).toBeEnabled({ timeout: 15_000 });
    await expect(page.locator(".stage-card")).toContainText(stage.title);
    await shot(page, `${place.id}-${stage.id}-map`);
    await begin.click();
    await playStage(page, stage, `${place.id}-${stage.id}`, stage === place.stages[0] ? wrongFirst : undefined);
  }
}

/** Collects browser errors and requests to other servers. */
export function watch(page: Page) {
  const problems: string[] = [], outside: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("request", (r) => { if (!/^(http:\/\/localhost:4188|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  return () => { expect(problems).toEqual([]); expect(outside).toEqual([]); };
}
