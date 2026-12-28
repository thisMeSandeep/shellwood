import { type Page, expect, test } from "@playwright/test";
import { mines } from "../../src/content/mines/place.ts";
import { places } from "../../src/content/openPlaces.ts";
import { playStages, shot, startWith, type, watch } from "./helpers.ts";

const before = places.slice(0, places.indexOf(mines)).flatMap((p) => p.stages.map((s) => s.id));
const ids = mines.stages.map((s) => s.id);

/** Opens the practice of a stage. */
async function practise(page: Page, id: string) {
  const index = ids.indexOf(id);
  await startWith(page, [...before, ...ids.slice(0, index)]);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  for (let n = 0; n < mines.stages[index].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
}

// Four parts that run at the same time
for (const [from, to] of [[0, 2], [2, 4], [4, 5]]) test(`stages ${from + 1} to ${to} of the mines`, async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, from)]);
  await expect(page.getByText(`${from} of 7 stages complete`)).toBeVisible();
  await shot(page, `world-mines-${from}`);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, mines, mines.stages.slice(from, to));
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await shot(page, `mines-after-${to}`);
  check();
});

test("the last two stages of the mines, and the end of the game", async ({ page }) => {
  const check = watch(page);
  await startWith(page, [...before, ...ids.slice(0, 5)], 11_375, 400);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await playStages(page, mines, mines.stages.slice(5));
  await expect(page.getByText("the crystals are shining")).toBeVisible();
  await page.waitForTimeout(2200);
  await shot(page, "mines-finished");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Night").check();
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(400);
  await shot(page, "mines-night");
  await page.getByRole("button", { name: "To the world map" }).click();
  await expect(page.locator(".world-clouds")).toHaveCount(0);
  await expect(page.getByText("every road is open")).toBeVisible();
  await shot(page, "farewell-first");
  for (let n = 0; n < 3; n++) await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Master Explorer, level 49: 57 stages and 61 of 171 stars")).toBeVisible();
  await shot(page, "farewell-last");
  await page.getByRole("button", { name: "Goodbye, Mira" }).click();
  await expect(page.getByRole("heading", { name: "Mines: Storage and Archives" })).toBeVisible();
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.locator(".shop-item", { hasText: "Miner" }).click();
  await expect(page.getByRole("button", { name: "Buy for 550" })).toBeVisible();
  await shot(page, "shop-miner");
  check();
});

test("the real gzip and tar work in the browser, and wide tables fit", async ({ page }) => {
  await practise(page, "mine-pack");
  const output = page.getByRole("log");
  await type(page, "tar -czf t.tar.gz tools && mkdir new && tar -xzf t.tar.gz -C new && diff tools/history.txt new/tools/history.txt && echo same");
  await expect(output).toContainText("echo samesame");
  await type(page, "gzip tools/history.txt; ls -lh tools; gunzip tools/history.txt.gz; tail -n 1 tools/history.txt");
  await expect(output).toContainText("history.txt.gz");
  await expect(output).not.toContainText("error");
  for (const command of ["df", "df -h", "free", "free -h", "tar -tvf t.tar.gz", "du -h"]) await type(page, command);
  await expect(output).toContainText("tools/ropes/long.txt");
  // Every line fits, and nothing is cut at the right
  expect(await output.locator("pre").evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))).toEqual([]);
  await shot(page, "mines-tables");
  await type(page, "clear");
  for (const command of ["df -h", "free -h"]) await type(page, command);
  // No number gets lost on a narrow screen
  await expect(output).toContainText(/\/dev\/sdb1 +4\.0M +[\d.]+M +[\d.]+M +\d+% \/home\/player\/mines/);
  await expect(output).toContainText(/Mem: +\S+Gi( +\S+Mi){4}/);
  await expect(output).toContainText(/buff\/cache +available/);
  await shot(page, "mines-df-free");
});
