// Takes the sharing picture and the screenshots for the install window from the built game.
// Run with: npm run build && npm run pictures
import { chromium, devices } from "@playwright/test";
import { preview } from "vite";
import { places } from "../../src/content/openPlaces.ts";
import { GAME_NAME, GAME_TAGLINE } from "../../src/content/game.ts";
import { startWith, type } from "../../tests/browser/helpers.ts";

const out = new URL("../../public/app/", import.meta.url).pathname;
const server = await preview({ preview: { port: 4199, strictPort: true } });
const browser = await chromium.launch({ channel: "chrome" });
const done = (count: number) => places.slice(0, count).flatMap((p) => p.stages.map((s) => s.id));

try {
  const phone = { ...devices["Pixel 7"], viewport: { width: 412, height: 824 }, deviceScaleFactor: 2 };
  await Promise.all(([["wide", { viewport: { width: 1280, height: 800 } }], ["narrow", phone]] as const).map(async ([name, options]) => {
    const context = await browser.newContext({ ...options, baseURL: "http://localhost:4199", serviceWorkers: "block", reducedMotion: "reduce" });
    const page = await context.newPage();
    await startWith(page, [...done(5), ...places[5].stages.slice(0, 1).map((s) => s.id)], 5600, 640);
    await page.waitForTimeout(500);
    if (name === "wide") await page.screenshot({ path: `${out}screen-wide-1.png` });
    await page.goto("/?rain=0");
    await page.getByRole("button", { name: "Continue as Asha" }).click();
    await page.getByRole("button", { name: "Village: Navigation" }).click();
    await page.getByRole("button", { name: "Enter", exact: true }).click();
    await page.waitForTimeout(2500);
    if (name === "narrow") await page.screenshot({ path: `${out}screen-narrow-1.png` });
    await page.getByRole("button", { name: "Stages" }).click();
    await page.getByRole("button", { name: /Start walking/ }).click();
    for (let n = 0; n < places[0].stages[2].learn.lines.length; n++) await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Try it" }).click();
    for (const command of ["pwd", "ls", "cd village", "ls"]) await type(page, command);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}screen-${name}-2.png` });
    await context.close();
  }));

  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto("http://localhost:4199/");
  const sprite = (image: string, left: number) => `<i style="position:absolute;bottom:34px;left:${left}px;width:156px;height:252px;background:url(./images/${image}.png) 0 0 / 624px auto;image-rendering:pixelated"></i>`;
  await page.evaluate((html) => { document.body.innerHTML = html; }, `<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:url(./images/village-scene.png) 38% 62% / 2560px auto;image-rendering:pixelated">
    <h1 style="position:absolute;left:0;right:0;top:44px;text-align:center;font-size:168px;line-height:1;color:#fff3d2;text-shadow:0 6px #3a2216,6px 0 #3a2216,-6px 0 #3a2216,0 -6px #3a2216,6px 6px #3a2216,-6px 6px #3a2216,6px -6px #3a2216,-6px -6px #3a2216,0 14px #3a2216">${GAME_NAME}</h1>
    <p style="position:absolute;left:50%;top:244px;transform:translateX(-50%);padding:8px 28px 12px;background:#3a2216;color:#f1e9d6;font-size:42px;white-space:nowrap">${GAME_TAGLINE}</p>
    <pre style="position:absolute;left:370px;bottom:42px;width:680px;margin:0;padding:22px 30px;background:#17282c;color:#f1e9d6;border:6px solid #3a2216;font:400 32px/1.45 'IBM Plex Mono'"><b style="color:#f9d768;font-weight:600">player:~$</b> ls\nnotes.txt\nvillage\n<b style="color:#f9d768;font-weight:600">player:~$</b> cd village</pre>
    ${sprite("mira", 160)}</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}social.png` });
} finally {
  await browser.close();
  await server.close();
}
