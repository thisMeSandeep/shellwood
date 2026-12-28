import { type Page, expect, test } from "@playwright/test";
import { harbour } from "../../src/content/harbour/place.ts";
import { places } from "../../src/content/openPlaces.ts";
import { playStages, pressKey, shot, startWith, type, watch } from "./helpers.ts";

const before = places.slice(0, places.indexOf(harbour)).flatMap((p) => p.stages.map((s) => s.id));
const ids = harbour.stages.map((s) => s.id);

/** Opens the practice of a stage. */
async function practise(page: Page, index: number) {
  await startWith(page, [...before, ...ids.slice(0, index)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  for (let n = 0; n < harbour.stages[index].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
}

// Three parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4]]) test(`stages ${from + 1} and ${to} of the harbour`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 6 stages complete`)).toBeVisible();
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, harbour, harbour.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator(".counts")).toContainText("500"); // two perfect stages of module 7
  await expect(page.locator(".counts")).toContainText("200");
  await page.waitForTimeout(1500);
  await shot(page, `harbour-after-${to}`);
  check();
});

test("the last two stages of the harbour, and the end of the game", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 4)], 8350, 400);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, harbour, harbour.stages.slice(4));
  await expect(page.getByText("Ships are calling from the north")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "harbour-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "harbour-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.locator(".world-clouds")).toHaveCount(0);
  await expect(page.getByText("every road is open")).toBeVisible();
  await shot(page, "farewell-first");
  for (let n = 0; n < 3; n++) await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Master Explorer, level 37: 45 stages and 49 of 135 stars")).toBeVisible();
  await shot(page, "farewell-last");
  await page.getByRole("button", { name: "Goodbye, Mira" }).click();
  await expect(page.getByRole("heading", { name: "Harbour: Networking" })).toBeVisible();
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Pirate" }).click();
  await expect(page.getByRole("button", { name: "Buy for 500" })).toBeVisible();
  await shot(page, "shop-pirate");
  check();
});

test("ssh changes the prompt and walks to the lighthouse, and exit comes back", async ({ page }) => {
  await practise(page, 3);
  const prompt = page.locator("label.prompt"), scene = page.locator(".scene-world");
  await expect(prompt).toHaveText("player:~/harbour/keeper$");
  await type(page, "ssh player@lighthouse");
  await expect(prompt).toHaveText("player@lighthouse:~$");
  await expect(scene).toHaveAttribute("data-place", "lighthouse");
  await type(page, "cd lamp");
  await expect(prompt).toHaveText("player@lighthouse:~/lamp$");
  await expect(scene).toHaveAttribute("data-walking", "false", { timeout: 6000 });
  await shot(page, "harbour-visit");
  await type(page, "exit");
  await expect(prompt).toHaveText("player:~/harbour/keeper$");
  await expect(scene).toHaveAttribute("data-place", "keeper");
  // Reset files also brings the player home
  await type(page, "ssh lighthouse");
  await expect(prompt).toHaveText("player@lighthouse:~$");
  await page.getByRole("button", { name: "Reset files" }).click();
  await expect(prompt).toHaveText("player:~/harbour/keeper$");
});

test("ping prints live until Ctrl+C, and the phone has keys for @ and :", async ({ page, isMobile }) => {
  await practise(page, 1);
  await type(page, "ping lighthouse");
  const output = page.getByRole("log");
  await expect(output.locator("pre")).toContainText(/(64 bytes from[^\n]*\n){3}/);
  await expect(page.locator("label.prompt")).toHaveCount(0);
  await shot(page, "harbour-ping");
  await pressKey(page, "Ctrl+C");
  await expect(output).toContainText("0% packet loss");
  await expect(output).toContainText(/time=\d+\.\d+ ms/);
  await type(page, "ip addr");
  await expect(output).toContainText("inet 10.0.0.5/24");
  // Every line fits, and nothing is cut at the right
  expect(await output.locator("pre").evaluateAll((all) => all.every((e) => e.scrollWidth <= e.clientWidth + 1))).toBe(true);
  await shot(page, "harbour-ip");
  if (!isMobile) return;
  const input = page.getByLabel("Command", { exact: true });
  await input.fill("ssh player");
  await page.locator(".phone-keys").getByRole("button", { name: "@", exact: true }).click();
  await page.locator(".phone-keys").getByRole("button", { name: ":", exact: true }).click();
  await expect(input).toHaveValue("ssh player@:");
});
