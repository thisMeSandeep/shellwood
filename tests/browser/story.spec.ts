import { expect, test } from "@playwright/test";
import { readingTime, story } from "../../src/content/story.ts";
import { plain, shot, start, watch } from "./helpers.ts";

const line = (i: number) => plain(story[i].text).replaceAll("{name}", "Asha");

test("Mira tells the story of Linux, and then the village opens", async ({ page }) => {
  const check = watch(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Hear the story of Linux" })).toBeHidden(); // a new player hears it anyway
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByRole("button", { name: "Enter the village" }).click();
  for (const i of story.keys()) {
    await expect(page.locator(".story-line")).toHaveText(line(i));
    await expect(page.getByText(`${i + 1} of ${story.length}`, { exact: true })).toBeVisible();
    // The picture is really drawn, and nothing falls out of the screen
    await expect.poll(() => page.locator(".story-picture").evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(200, 60, 1, 1).data[3])).toBe(255);
    const box = (await page.locator(".story .panel").boundingBox())!, screen = page.viewportSize()!;
    expect(box.y).toBeGreaterThan(60);
    expect(box.y + box.height).toBeLessThanOrEqual(screen.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (process.env.SCREENSHOTS) await page.waitForTimeout(1000); // the picture appears slowly
    await shot(page, `story-${String(i + 1).padStart(2, "0")}`);
    if (i < story.length - 1) await page.keyboard.press("Enter"); // "Next" has the focus
  }
  await expect(page.getByRole("button", { name: "Pause" })).toBeHidden();
  await page.getByRole("button", { name: "Begin the adventure" }).click();
  await expect(page.getByText("Here is our village, Asha.")).toBeVisible();
  check();
});

test("the story goes on by itself, waits when it is paused, and can be heard again", async ({ page }) => {
  const check = watch(page);
  await start(page);
  await page.goto("/");
  await shot(page, "story-start");
  await page.getByRole("button", { name: "Hear the story of Linux" }).click();
  await expect(page.locator(".story-line")).toHaveText(line(0));
  await page.waitForTimeout(3000);
  await expect(page.locator(".story-line")).toHaveText(line(0)); // there is time to read
  await expect(page.locator(".story-line")).toHaveText(line(1), { timeout: readingTime(story[0].text) * 1000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(readingTime(story[1].text) * 1000 + 1000);
  await expect(page.locator(".story-line")).toHaveText(line(1));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".story-line")).toHaveText(line(2), { timeout: readingTime(story[1].text) * 1000 + 2000 });
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator(".story-line")).toHaveText(line(1));
  await page.getByRole("button", { name: "Skip story" }).click();
  await expect(page.locator(".world-picture")).toBeVisible();
  check();
});

test("the story works with reduced motion on a low screen", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await expect(page.locator(".story-line")).toHaveText(line(0));
  await expect.poll(() => page.locator(".story-picture").evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(200, 60, 1, 1).data[3])).toBe(255);
  await shot(page, "story-low");
  for (const name of ["Next", "Pause", "Skip story"]) await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".story-line")).toHaveText(line(1), { timeout: readingTime(story[0].text) * 1000 + 2000 });
});
