import { expect, test } from "@playwright/test";

const shots = process.env.SCREENSHOTS;
test.skip(({ isMobile }) => isMobile, "These tests set their own screen sizes");

for (const [width, height] of [[360, 640], [360, 360], [1920, 1080]]) {
  test(`fits a ${width} x ${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = async () => expect(await page.evaluate(() => [...document.querySelectorAll("button, input, h1, .panel")]
      .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1); }).map((e) => e.textContent))).toEqual([]);
    await page.goto("/");
    await page.getByRole("button", { name: "Start" }).click();
    await page.getByLabel("Your name").fill("A long name here");
    await fits();
    await page.getByRole("button", { name: "Enter the village" }).click();
    await page.getByRole("button", { name: "Skip story" }).click();
    await expect(page.locator("canvas")).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).click();
    await fits();
    await page.waitForTimeout(400);
    if (shots) await page.screenshot({ path: `${shots}/size-${width}x${height}-map.png` });
    await page.getByRole("button", { name: "Shop", exact: true }).click();
    await page.locator(".shop-item", { hasText: "Ninja" }).click();
    await fits();
    if (shots) await page.screenshot({ path: `${shots}/size-${width}x${height}-shop.png` });
    await page.getByRole("button", { name: "Close" }).click();
    await page.getByRole("button", { name: "Stages" }).click();
    await fits();
    await page.getByRole("button", { name: /Where am I/ }).click();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Try it" }).click();
    const input = page.getByLabel("Command", { exact: true });
    for (const command of ["ls", "pwd"]) { await input.fill(command); await page.keyboard.press("Enter"); }
    await page.getByRole("button", { name: "Go to the task" }).click();
    await input.fill("whoami");
    await page.keyboard.press("Enter");
    await fits();
    // The task, the newest output and the input are all visible together
    await expect(page.getByText("Show its full path.")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".terminal pre").last()).toBeInViewport({ ratio: 1 });
    await expect(input).toBeInViewport({ ratio: 1 });
    if (shots) await page.screenshot({ path: `${shots}/size-${width}x${height}-task.png` });
  });
}

test("the stage list replaces the map when the map cannot start", async ({ page }) => {
  await page.route("**/images/village.png", (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await page.getByRole("button", { name: "Skip story" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: /Where am I/ }).click();
  await expect(page.getByRole("heading", { name: "Mira" })).toBeVisible();
});

test("reduced motion moves the character without walking", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByRole("button", { name: "Enter the village" }).click();
  await page.getByRole("button", { name: "Skip story" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeEnabled({ timeout: 1000 });
});

test("the form for a new player is in the center", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  const form = (await page.locator(".create").boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(Math.abs(form.x + form.width / 2 - width / 2)).toBeLessThan(10);
  expect(Math.abs(form.y + form.height / 2 - height / 2)).toBeLessThan(10);
});
