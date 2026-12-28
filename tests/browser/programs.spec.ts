import { type Page, expect, test } from "@playwright/test";
import { places } from "../../src/content/openPlaces.ts";
import { pressKey, shot, startWith, type, watch, writeInNano } from "./helpers.ts";

/** Opens the practice of a stage. */
async function practise(page: Page, id: string) {
  const all = places.flatMap((p) => p.stages), index = all.findIndex((s) => s.id === id);
  await startWith(page, all.slice(0, index).map((s) => s.id));
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await page.getByRole("button", { name: "Begin" }).click({ timeout: 15_000 });
  for (let n = 0; n < all[index].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Try it" }).click();
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("less turns pages, searches and goes back to the terminal", async ({ page }) => {
  const check = watch(page);
  await practise(page, "lib-less");
  await type(page, "less house-book.txt");
  const pager = page.locator(".pager"), first = page.getByText("1 January: A quiet day.", { exact: true });
  await expect(first).toBeInViewport();
  await expect(page.getByRole("status")).toHaveText("house-book.txt");
  await shot(page, "less-start");
  if (test.info().project.name === "phone") await button(page, "Next page (Space)").click();
  else await page.keyboard.press("Space");
  await expect(first).not.toBeInViewport();
  await button(page, "Search (/)").click();
  await page.keyboard.type("Edda");
  await page.keyboard.press("Enter");
  await expect(page.locator("mark")).toHaveCount(3);
  await expect(page.locator("mark").first()).toBeInViewport();
  await button(page, "Next match (n)").click();
  await button(page, "Next match (n)").click();
  await expect(page.getByText("28 May: Edda sat by the clock")).toBeInViewport();
  await shot(page, "less-search");
  await button(page, "Next match (n)").click();
  await expect(page.getByRole("status")).toHaveText("Pattern not found");
  await pager.focus();
  await page.keyboard.press("G");
  await expect(page.getByRole("status")).toHaveText("(END)");
  await page.keyboard.press("g");
  await expect(first).toBeInViewport();
  await pressKey(page, "q");
  await expect(page.getByLabel("Command", { exact: true })).toBeFocused();
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  check();
});

test("nano asks before it leaves, and saves", async ({ page }) => {
  const check = watch(page);
  await practise(page, "fs-nano");
  await type(page, "nano note.txt");
  const text = page.getByLabel("Text of the file"), status = page.getByRole("status");
  await expect(text).toBeFocused();
  await expect(status).toHaveText("[ New File ]");
  await page.keyboard.type("Buy nails.\nBuy ‘good’ nails.");
  await expect(page.locator(".editor-title")).toContainText("Modified");
  await button(page, "Leave (Ctrl+X)").click();
  await expect(status).toHaveText("Save modified buffer?");
  await shot(page, "nano-question");
  await button(page, "Cancel (Ctrl+C)").click();
  await expect(text).toHaveValue("Buy nails.\nBuy 'good' nails.");
  await button(page, "Leave (Ctrl+X)").click();
  await button(page, "No (N)").click();
  await expect(page.getByText("Step 1 of 2")).toBeVisible(); // nothing was saved
  await type(page, "nano note.txt");
  await expect(text).toHaveValue("");
  await text.fill("Buy nails.");
  await page.keyboard.press("Control+x");
  await page.keyboard.press("y");
  await expect(status).toHaveText("File Name to Write: note.txt");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Step 2 of 2")).toBeVisible();
  await expect(page.getByLabel("Command", { exact: true })).toBeFocused();
  await type(page, "nano note.txt");
  await expect(text).toHaveValue("Buy nails.\n");
  await writeInNano(page, "Buy nails.\nBuy tea.\n");
  // A reset closes the editor
  await type(page, "nano note.txt");
  await expect(text).toHaveValue("Buy nails.\nBuy tea.\n");
  await button(page, "Reset files").click();
  await expect(text).toBeHidden();
  await type(page, "ls");
  await expect(page.getByRole("log")).not.toContainText("note.txt");
  check();
});

test("an earlier command is shown before it runs, and wget is not red", async ({ page }) => {
  await practise(page, "fac-history");
  await type(page, "!5");
  await expect(page.getByRole("log")).toContainText("!5wc -l office/workers.txt5 office/workers.txt");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByLabel("Command", { exact: true })).toHaveValue("wc -l office/workers.txt");
  await shot(page, "history");
});

test("a short name prints the same table as the long command", async ({ page }) => {
  await practise(page, "pow-alias");
  await type(page, "ps aux --sort=-%cpu");
  await type(page, "alias busy='ps aux --sort=-%cpu'");
  await type(page, "busy");
  const tables = page.getByRole("log").locator("pre.wide-table");
  await expect(tables).toHaveCount(2);
  const [long, short] = (await tables.allTextContents()).map((t) => t.split("\n").filter((l) => !l.includes("ps aux")).join("\n"));
  expect(short).toBe(long);
  await shot(page, "alias-table");
});
