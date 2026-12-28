import { castleLayout, moat } from "../../src/content/castle/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { door, glowingWindow, house } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, bush, castleStone, flagstone, orangeRoof, paleStone, stone, tealRoof, water, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const heath = ["#5f7a4a", "#6f8a55", "#809a62", "#90a96f", "#a9bd86"];
const DARK_GLASS = ["#2b3344", "#38435a", "#4a5670", "#6b7a92"];
const RED = ["#7f1d28", "#a92c38", "#cf4650", "#e8787c"], GOLD = "#f0b63c";

/** Big grey blocks. "light" goes from 0, in shadow, to 1. */
function blocks(x: number, y: number, light = 0.6): string {
  const row = Math.floor(y / 9), at = x + (row % 2) * 8, seam = y % 9 === 0 || at % 16 === 0;
  const shade = (light > 0.75 ? 3 : light > 0.35 ? 2 : 1) + (hash(Math.floor(at / 16), row, 9) > 0.78 ? (hash(Math.floor(at / 16), row, 10) > 0.5 ? 1 : -1) : 0);
  return castleStone[seam ? Math.max(0, shade - 2) : Math.max(0, Math.min(4, shade))];
}

function crenels(c: Canvas, x: number, y: number, w: number): void {
  const count = Math.max(2, Math.round(w / 15)), step = w / count;
  c.box(x - 3, y - 2, w + 6, 7, castleStone[4], INK);
  for (let i = 0; i < count; i++) c.box(x - 2 + i * step + (step - 9) / 2 + 1, y - 12, 10, 11, (px, py) => castleStone[py < y - 9 ? 4 : px > x + i * step + step * 0.6 ? 2 : 3], INK);
}

function slit(c: Canvas, cx: number, bottom: number, half: number, h: number, lit: boolean): void {
  const glass = lit ? window : DARK_GLASS;
  const inside = (x: number, y: number, r: number) => y <= bottom && Math.abs(x - cx) <= r && (y >= bottom - h + r || Math.hypot(x - cx, y - (bottom - h + r)) <= r + 0.3);
  for (let y = bottom - h - 3; y <= bottom + 2; y++) for (let x = cx - half - 3; x <= cx + half + 3; x++) {
    if (inside(x, y, half)) c.set(x, y, (half > 5 && x === cx) || (half > 5 && (bottom - y) % 10 === 9) ? "#2e3340" : glass[y < bottom - h * 0.6 ? 3 : x < cx ? 2 : 1]);
    else if (inside(x, y, half + 1)) c.set(x, y, INK);
    else if (inside(x, y, half + 3)) c.set(x, y, castleStone[4]);
  }
  c.box(cx - half - 4, bottom + 1, half * 2 + 9, 4, castleStone[4], INK);
}

function flag(c: Canvas, x: number, y: number, wave: number, up: boolean): void {
  c.rect(x, y - 24, 2, 26, wood[1]); c.ellipse(x + 0.5, y - 25, 2, 2, GOLD);
  if (!up) return;
  for (let k = 0; k < 24; k++) {
    const drop = Math.sin(k / 4 + wave * 1.6) * (k / 12), length = 12 - (k > 17 ? Math.abs(k - 24) * 0 : 0);
    for (let j = 0; j < length; j++) if (k < 18 || Math.abs(j - 5.5) > (k - 18) * 0.9) c.set(x + 2 + k, y - 23 + j + drop, RED[Math.sin(k / 4 + wave * 1.6) > 0.3 ? 3 : j > 8 ? 1 : 2]);
  }
  c.rect(x + 7, y - 19 + Math.sin(1.7 + wave * 1.6) * 0.5, 4, 4, GOLD);
}

/** A round tower with a pointed roof. */
function tower(c: Canvas, x: number, r: number, top: number, base: number, cone: number, lit: boolean, wave: number): void {
  for (let y = top; y < base; y++) for (let px = Math.round(x - r); px <= x + r; px++) c.set(px, y, blocks(px + Math.round(Math.abs(px - x) ** 2 / r / 3), y, y < top + 10 ? 0.2 : 0.95 - (px - x + r) / (r * 2.1)));
  c.box(x - r - 4, top - 4, r * 2 + 9, 9, castleStone[4], INK);
  for (let k = 0; k * 9 < r * 2; k++) c.rect(x - r + k * 9, top + 5, 4, 4, castleStone[1]);
  c.polygon([[x - r - 7, top - 3], [x, top - cone], [x + r + 7, top - 3]], (px, py) => {
    const k = Math.floor((top - py) / 8), side = (px - x) / (((py - top + cone) / cone) * (r + 7) + 1);
    return tealRoof[(top - py) % 8 === 0 ? 0 : Math.max(0, Math.min(4, (side < -0.35 ? 4 : side < 0.2 ? 3 : side < 0.7 ? 2 : 1) - (hash(Math.floor((side + 1) * 4), k, 5) > 0.75 ? 1 : 0)))];
  });
  c.box(x - r - 8, top - 5, r * 2 + 17, 5, tealRoof[1], INK);
  flag(c, x, top - cone + 2, wave, lit);
}

const banner = (c: Canvas, x: number, y: number, h: number) => {
  c.box(x - 9, y - 2, 19, 4, wood[3], INK); c.polygon([[x - 7, y + 2], [x + 8, y + 2], [x + 8, y + h], [x, y + h - 7], [x - 7, y + h]], (px) => RED[px < x - 4 ? 3 : px > x + 4 ? 1 : 2]);
  c.ellipse(x + 0.5, y + h * 0.42, 4, 4, GOLD); c.ellipse(x + 0.5, y + h * 0.42, 1.8, 1.8, RED[1]);
};

function castleHall(open: boolean, wave = 0): Canvas {
  const c = new Canvas(490, 372), cx = 245, base = 366;
  // The keep, behind everything
  tower(c, cx - 62, 21, base - 208, base - 80, 62, open, wave + 1); tower(c, cx + 62, 21, base - 208, base - 80, 62, open, wave + 2);
  c.rect(cx - 50, base - 214, 100, 130, (x, y) => blocks(x, y, x < cx + 20 ? 0.6 : 0.4)); crenels(c, cx - 50, base - 214, 100);
  tower(c, cx, 27, base - 246, base - 150, 74, open, wave);
  slit(c, cx, base - 206, 6, 24, open); for (const x of [-60, 60]) slit(c, cx + x, base - 154, 4, 20, open);
  for (const x of [-30, 30]) slit(c, cx + x, base - 136, 6, 26, open);
  // The front wall with its corner towers
  c.rect(cx - 200, base - 108, 400, 108, (x, y) => (y > base - 10 ? castleStone[y === base - 9 ? 4 : hash(Math.floor(x / 14), 1, 3) > 0.5 ? 1 : 2] : blocks(x, y, y < base - 98 ? 0.2 : 0.6)));
  crenels(c, cx - 196, base - 108, 392);
  for (const x of [-198, 198]) { tower(c, cx + x, 33, base - 160, base, 74, open, wave + (x < 0 ? 2 : 3)); slit(c, cx + x, base - 104, 5, 24, open); slit(c, cx + x, base - 40, 5, 24, open); }
  for (const x of [-138, -102, 102, 138]) slit(c, cx + x, base - 36, 8, 38, open);
  // The great door between two square towers
  for (const x of [-60, 60]) { c.box(cx + x - 19, base - 132, 38, 132, (px, py) => blocks(px, py, px < cx + x + 5 ? 0.8 : 0.4), INK); crenels(c, cx + x - 19, base - 132, 38); if (open) banner(c, cx + x, base - 108, 54); else slit(c, cx + x, base - 70, 4, 20, false); }
  c.rect(cx - 41, base - 122, 82, 122, (x, y) => blocks(x, y, 0.75)); crenels(c, cx - 41, base - 122, 82);
  c.ellipse(cx, base - 98, 12, 12, INK); c.ellipse(cx, base - 98, 11, 11, castleStone[4]); c.ellipse(cx, base - 98, 8, 8, (x, y) => (open ? window : DARK_GLASS)[x + y < cx + base - 98 ? 3 : 1]); c.line(cx - 8, base - 98, cx + 8, base - 98, INK); c.line(cx, base - 106, cx, base - 90, INK);
  const arch = (x: number, y: number, r: number, h: number) => y <= base && Math.abs(x - cx) <= r && (y >= base - h + r || Math.hypot(x - cx, y - base + h - r) <= r + 0.3);
  for (let y = base - 82; y < base; y++) for (let x = cx - 36; x <= cx + 36; x++) {
    if (arch(x, y, 29, 72)) {
      if (!open) c.set(x, y, x === cx || (x - cx + 58) % 7 === 0 ? wood[0] : (base - y) % 24 < 4 ? stone[1] : wood[x < cx ? 3 : 2]);
      else c.set(x, y, Math.abs(x - cx) > 21 ? wood[x < cx ? 3 : 1] : window[y > base - 10 ? 0 : Math.hypot(x - cx, (y - base + 34) * 0.7) < 13 ? 3 : 1]);
    } else if (arch(x, y, 30, 73)) c.set(x, y, INK);
    else if (arch(x, y, 35, 78)) c.set(x, y, castleStone[(Math.floor(Math.atan2(y - base + 44, x - cx) * 5) & 1) + 3]);
  }
  if (open) { c.rect(cx - 6, base - 30, 13, 30, (x) => RED[x < cx - 3 ? 3 : x > cx + 3 ? 1 : 2]); for (const x of [-15, 15]) { c.rect(cx + x - 1, base - 26, 3, 26, GOLD); c.ellipse(cx + x + 0.5, base - 29, 2.4, 3.6, "#fffbe0"); } }
  else for (const x of [-6, 6]) { c.ellipse(cx + x, base - 34, 3, 3, INK); c.ellipse(cx + x, base - 34, 1.6, 1.6, GOLD); }
  c.outline(INK);
  return c;
}

/** The way through the wall. Its opening stays empty, so people can be seen in it. */
function gatehouse(open: boolean): Canvas {
  const c = new Canvas(134, 128), cx = 67, base = 122;
  for (const x of [-42, 42]) { c.box(cx + x - 20, base - 84, 41, 84, (px, py) => blocks(px, py, px < cx + x + 6 ? 0.8 : 0.4), INK); crenels(c, cx + x - 20, base - 84, 41); slit(c, cx + x, base - 44, 4, 20, open); }
  c.rect(cx - 21, base - 78, 42, 78, (x, y) => (Math.abs(x - cx) <= 18 && (y >= base - 40 || Math.hypot(x - cx, y - base + 40) <= 18.4) ? null : blocks(x, y, 0.5)));
  crenels(c, cx - 21, base - 78, 42);
  for (let a = 0; a <= 40; a++) { const t = Math.PI + (a / 40) * Math.PI; c.rect(cx + Math.cos(t) * 20 - 1, base - 40 + Math.sin(t) * 20 - 1, 3, 3, castleStone[4]); }
  if (open) for (let x = cx - 15; x <= cx + 15; x += 6) { c.rect(x, base - 57, 2, 12, stone[1]); c.set(x, base - 45, stone[0]); }
  else {
    // The bridge is pulled up in front of the opening
    c.box(cx - 19, base - 62, 39, 62, (x, y) => ((base - y) % 9 === 0 ? wood[0] : (base - y) % 9 === 8 ? wood[5] : hash(x >> 3, Math.floor((base - y) / 9), 4) > 0.8 ? wood[3] : wood[4]), INK);
    c.rect(cx - 15, base - 61, 3, 60, stone[1]); c.rect(cx + 13, base - 61, 3, 60, stone[1]);
    for (const x of [-14, 14]) c.line(cx + x, base - 62, cx + x * 1.6, base - 76, stone[2], 2);
  }
  c.outline(INK);
  return c;
}

function drawbridge(): Canvas {
  const c = new Canvas(50, 92);
  c.rect(4, 0, 42, 92, (x, y) => (y % 9 === 0 ? wood[0] : y % 9 === 1 ? wood[5] : y % 9 > 6 ? wood[2] : hash(x >> 3, Math.floor(y / 9), 4) > 0.86 ? wood[3] : wood[4]));
  for (const x of [1, 44]) c.box(x, 0, 5, 92, wood[3], INK);
  return c;
}

function castleWall(): Canvas {
  const c = new Canvas(118, 56);
  c.rect(0, 14, 118, 42, (x, y) => (y > 50 ? castleStone[y === 51 ? 4 : 1] : blocks(x + 5, y + 3, y < 24 ? 0.2 : 0.55)));
  c.rect(0, 12, 118, 5, castleStone[4]); c.rect(0, 11, 118, 1, INK); c.rect(0, 17, 118, 1, INK); c.rect(0, 55, 118, 1, INK);
  for (let x = 4; x < 118; x += 20) { c.box(x, 1, 12, 12, (px, py) => castleStone[py < 4 ? 4 : px > x + 7 ? 2 : 3], INK); }
  return c;
}

/** One of the castle's guards. */
function guard(c: Canvas, x: number, y: number, awake: boolean): void {
  c.rect(x - 5, y - 7, 4, 7, "#4a535f"); c.rect(x + 1, y - 7, 4, 7, "#3b434e");
  c.box(x - 7, y - 20, 14, 14, (px) => (Math.abs(px - x) < 3 ? RED[2] : px < x ? stone[4] : stone[2]), INK); c.rect(x - 6, y - 12, 12, 1, GOLD);
  c.box(x - 6, y - 32, 13, 13, "#e8b48c", INK); c.box(x - 7, y - 35, 15, 7, (px) => (px < x ? "#dbe2e5" : "#a3afb9"), INK); c.ellipse(x, y - 37, 2, 3, RED[2]);
  if (awake) { c.rect(x - 3, y - 26, 2, 3, INK); c.rect(x + 2, y - 26, 2, 3, INK); c.rect(x - 1, y - 21, 3, 1, "#a65a3c"); } else { c.rect(x - 4, y - 25, 3, 1, INK); c.rect(x + 2, y - 25, 3, 1, INK); c.rect(x, y - 22, 2, 2, "#a65a3c"); }
  c.rect(x + 9, y - 40, 2, 40, wood[3]); c.polygon([[x + 7, y - 40], [x + 10, y - 48], [x + 13, y - 40]], stone[4]);
}

function guardPost(awake: boolean): Canvas {
  const c = new Canvas(86, 92), base = 86;
  c.box(16, base - 58, 34, 58, (x, y) => ((Math.floor((x + y) / 8) & 1) ? RED[2] : "#fbf1dc"), INK);
  c.box(21, base - 46, 24, 46, awake ? "#7d4f26" : "#2c2019", INK);
  c.polygon([[10, base - 57], [33, base - 78], [56, base - 57]], (x) => tealRoof[x < 30 ? 3 : 2]); c.box(9, base - 59, 48, 5, tealRoof[4], INK); c.ellipse(33, base - 79, 2.6, 2.6, GOLD);
  c.box(6, base - 48, 9, 12, awake ? window[2] : "#5f707b", INK); c.rect(8, base - 51, 5, 3, INK);
  guard(c, 62, base, awake);
  if (!awake) for (const [x, y, s] of [[70, 40, 4], [76, 31, 5]]) { c.rect(x, base - y - s, s, 1, "#fbf6e6"); c.line(x + s - 1, base - y - s, x, base - y - 1, "#fbf6e6"); c.rect(x, base - y - 1, s, 1, "#fbf6e6"); }
  c.outline(INK);
  return c;
}

function pigeon(c: Canvas, x: number, y: number, flying: boolean, letter: boolean): void {
  c.ellipse(x, y, 5, 3.4, "#f4f1ea"); c.ellipse(x + 4, y - 3, 2.6, 2.6, "#ffffff"); c.set(x + 5, y - 3, INK); c.rect(x + 7, y - 3, 2, 1, "#e08a3a"); c.rect(x - 8, y - 1, 4, 2, "#d8d4c8");
  if (flying) c.polygon([[x - 3, y - 2], [x - 5, y - 11], [x + 3, y - 2]], "#dfe4e8"); else c.ellipse(x - 1, y - 0.5, 3.4, 2, "#cfd6db");
  if (letter) { c.box(x + 5, y, 10, 7, "#fbf6e6", INK); c.ellipse(x + 10, y + 3.5, 1.6, 1.6, RED[2]); }
}

function pigeonHouse(step: 0 | 1 | 2): Canvas {
  const c = new Canvas(92, 128), cx = 44, base = 122;
  c.box(cx - 4, base - 60, 9, 60, wood[3], INK); c.line(cx - 18, base - 46, cx - 4, base - 30, wood[2], 3); c.line(cx + 18, base - 46, cx + 4, base - 30, wood[2], 3);
  c.box(cx - 26, base - 92, 53, 44, (x) => ((x - cx + 26) % 9 === 0 ? wood[1] : wood[4]), INK); c.box(cx - 31, base - 50, 63, 5, wood[5], INK);
  for (const [x, y] of [[-14, -78], [14, -78], [-14, -58], [14, -58]]) { c.ellipse(cx + x, base + y, 6, 6.6, INK); c.ellipse(cx + x, base + y, 5, 5.6, step ? "#7d4f26" : "#3a2b21"); }
  c.polygon([[cx - 36, base - 91], [cx, base - 118], [cx + 37, base - 91]], (x, y) => tealRoof[(base - y) % 7 === 0 ? 0 : x < cx ? 3 : 2]); c.box(cx - 37, base - 93, 75, 4, tealRoof[4], INK);
  if (step) { pigeon(c, cx - 15, base - 55, false, false); pigeon(c, cx + 12, base - 75, false, false); pigeon(c, cx + (step === 1 ? 24 : 26), base - (step === 1 ? 104 : 107), step === 2, true); }
  else for (const [x, y] of [[-30, -4], [18, -2], [30, -7]]) { c.box(cx + x, base + y - 4, 11, 7, "#fbf6e6", INK); c.line(cx + x + 1, base + y - 3, cx + x + 5, base + y, "#a89a7c"); c.line(cx + x + 5, base + y, cx + x + 9, base + y - 3, "#a89a7c"); }
  c.outline(INK);
  return c;
}

function chests(open: boolean): Canvas {
  const c = new Canvas(164, 66), base = 60;
  [RED, tealRoof, orangeRoof].forEach((ramp, i) => {
    const x = 8 + i * 52, metal = open ? GOLD : stone[2];
    if (open) {
      c.box(x, base - 46, 44, 16, ramp[1], INK); c.rect(x + 3, base - 43, 38, 10, wood[1]);
      c.rect(x + 2, base - 32, 40, 6, window[1]);
      if (i === 0) { c.box(x + 12, base - 41, 20, 15, "#3b7f84", INK); c.rect(x + 14, base - 39, 2, 11, GOLD); }
      if (i === 1) { c.box(x + 8, base - 40, 26, 13, "#fbf6e6", INK); for (const k of [0, 3, 6]) c.rect(x + 11, base - 37 + k, 20 - k, 1, "#8b8374"); }
      if (i === 2) { c.ellipse(x + 17, base - 33, 8, 7, INK); c.ellipse(x + 17, base - 33, 7, 6, wood[4]); c.ellipse(x + 17, base - 33, 2, 2, INK); c.line(x + 22, base - 38, x + 35, base - 48, wood[2], 3); }
    } else c.box(x, base - 38, 44, 14, (_, y) => ramp[y < base - 35 ? 3 : 2], INK);
    c.box(x, base - 26, 44, 26, (px) => ramp[(px - x) % 11 === 0 ? 0 : 1 + (px < x + 6 ? 1 : 0)], INK);
    for (const k of [4, 36]) c.box(x + k, base - (open ? 26 : 38), 5, open ? 26 : 38, metal, INK);
    c.box(x + 16, base - 24, 12, 13, metal, INK); c.rect(x + 21, base - 20, 2, 5, INK);
    if (!open) { c.line(x + 1, base - 30, x + 43, base - 4, stone[1], 2); c.line(x + 43, base - 30, x + 1, base - 4, stone[1], 2); c.box(x + 15, base - 23, 14, 12, stone[3], INK); c.rect(x + 21, base - 19, 2, 5, INK); }
  });
  c.outline(INK);
  return c;
}

function kitchen(lit: boolean): Canvas {
  const c = house({ half: 60, depth: 50, rise: 38, wall: 46, roof: orangeRoof, walls: "stone", chimney: 26 });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  for (const x of [-34, 34]) glowingWindow(c, cx + x - 8, base - 34, 16, 14, true, lit);
  door(c, cx, base, 20, 32);
  // A sign with a pot
  c.box(cx - 12, base - 66, 24, 16, lit ? "#fbf6e6" : paleStone[1], INK); c.ellipse(cx, base - 56, 6, 4, INK); c.rect(cx - 8, base - 60, 16, 2, INK);
  if (lit) {
    c.rect(cx - 6, base - 25, 12, 25, window[1]); c.rect(cx - 3, base - 22, 6, 22, window[2]);
    c.box(cx + 24, base - 7, 30, 4, wood[5], INK); c.rect(cx + 27, base - 3, 3, 6, wood[2]); c.rect(cx + 48, base - 3, 3, 6, wood[2]);
    c.box(cx + 30, base - 15, 18, 8, "#f4e3c4", INK); c.box(cx + 33, base - 21, 12, 7, RED[2], INK); c.ellipse(cx + 39, base - 23, 2.2, 2.2, "#b32545"); // cherry cake
  } else { c.box(cx - 14, base - 20, 29, 5, wood[4], INK); c.box(cx - 4, base - 24, 9, 11, stone[3], INK); c.rect(cx, base - 20, 1, 4, INK); }
  c.outline(INK);
  return c;
}

function torch(step: number): Canvas {
  const c = new Canvas(26, 58);
  c.box(11, 22, 4, 32, wood[2], INK); c.box(7, 17, 12, 8, stone[1], INK); c.box(7, 52, 12, 5, stone[2], INK);
  const lean = [0, 1.5, -1.5][step - 1], tall = [13, 11, 15][step - 1];
  c.polygon([[7, 18], [13 + lean, 18 - tall], [19, 18]], "#e2694a"); c.ellipse(13, 14, 5.6, 5, "#e2694a"); c.ellipse(13 + lean * 0.4, 14, 4, 4.4, GOLD); c.ellipse(13, 15.5, 2.2, 3, "#fffbe0");
  return c;
}

function statue(): Canvas {
  const c = new Canvas(38, 78), cx = 19, base = 72;
  c.box(cx - 13, base - 18, 27, 18, (x) => castleStone[x < cx ? 3 : 2], INK); c.box(cx - 16, base - 21, 33, 5, castleStone[4], INK);
  c.rect(cx - 5, base - 32, 4, 11, castleStone[2]); c.rect(cx + 2, base - 32, 4, 11, castleStone[1]);
  c.box(cx - 8, base - 48, 17, 18, (x) => castleStone[x < cx - 2 ? 4 : x < cx + 4 ? 3 : 1], INK); c.box(cx - 5, base - 60, 11, 12, (x) => castleStone[x < cx ? 4 : 2], INK); c.rect(cx - 3, base - 55, 7, 2, INK);
  c.rect(cx, base - 44, 2, 22, castleStone[4]); c.rect(cx - 4, base - 40, 10, 2, castleStone[4]);
  c.outline(INK);
  return c;
}

function target(): Canvas {
  const c = new Canvas(44, 58);
  c.line(14, 34, 8, 54, wood[2], 3); c.line(30, 34, 36, 54, wood[2], 3);
  for (const [r, color] of [[19, INK], [18, "#e0bb83"], [15, "#fbf1dc"], [11, RED[2]], [7, "#fbf1dc"], [3, RED[2]]] as const) c.ellipse(22, 22, r, r, color);
  c.line(24, 20, 36, 10, wood[1], 2); c.polygon([[34, 8], [40, 5], [38, 12]], "#3b7f84");
  c.outline(INK);
  return c;
}

function roseBush(): Canvas {
  const c = new Canvas(56, 38), next = random(17);
  foliage(c, [[15, 22, 12], [28, 17, 14], [41, 22, 12]].map(([x, y, r]) => ({ x, y, r })), bush, 61, 0.12);
  for (let i = 0; i < 13; i++) { const x = 9 + next() * 38, y = 9 + next() * 19; c.ellipse(x, y, 2.6, 2.4, RED[1]); c.ellipse(x - 0.4, y - 0.5, 1.7, 1.5, RED[3]); }
  c.outline(INK);
  return c;
}

function carpet(): Canvas {
  const c = new Canvas(36, 38);
  c.rect(0, 0, 36, 38, (x) => (x < 2 || x > 33 ? RED[0] : x < 5 || x > 30 ? GOLD : RED[(x + 3) % 9 === 0 ? 1 : 2]));
  return c;
}

export function castleGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT), next = random(31);
  const squares = [[890, 420, 270, 46], [300, 484, 96, 30], [566, 404, 92, 26], [400, 352, 108, 24], [760, 712, 118, 62]];
  const near = (x: number, y: number) => Math.max(...squares.map(([px, py, rx, ry]) => 1 - Math.pow(Math.abs((x - px) / rx), 3) - Math.pow(Math.abs((y - py) / ry), 3)));
  const bank = (x: number, y: number) => moat.half + (noise(x / 14, y > moat.y ? 3 : 9, 7) - 0.5) * 7 - Math.abs(y - moat.y);
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const n = noise(x / 90, y / 46, 71) * 0.62 + noise(x / 26, y / 15, 72) * 0.26 + noise(x / 5, y / 3, 73) * 0.12;
    c.set(x, y, n < 0.4 ? heath[1] : n > 0.66 ? heath[3] : heath[2]);
    const d = near(x, y) + (noise(x / 9, y / 6, 74) - 0.5) * 0.14;
    if (d < 0) continue;
    const row = Math.floor(y / 10), at = x + (row % 2) * 10, tone = hash(Math.floor(at / 20), row, 6);
    c.set(x, y, d < 0.05 ? castleStone[1] : y % 10 === 0 || at % 20 === 0 ? castleStone[1] : y % 10 === 1 ? castleStone[4] : castleStone[tone > 0.75 ? 4 : tone < 0.25 ? 2 : 3]);
  }
  const grass = (x: number, y: number) => near(x, y) < -0.05 && bank(x, y) < -8;
  for (let i = 0; i < 1600; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? heath[0] : heath[4];
    if (grass(x, y)) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); }
  }
  // Heather
  for (let i = 0; i < 70; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, purple = next() < 0.65;
    for (let k = 0; k < 7; k++) { const fx = x + (next() - 0.5) * 32, fy = y + (next() - 0.5) * 16; if (!grass(fx, fy)) continue; if (purple) { c.rect(fx, fy - 2, 1, 3, "#8f6aa8"); c.set(fx + 1, fy - 1, "#b897cc"); } else flower(c, fx, fy, "#f3ecff"); }
  }
  drawPath(c, smoothPath(castleLayout.exitPath), 81, flagstone);
  drawPath(c, mainPath(castleLayout), 82, flagstone);

  // The moat covers the path, until the bridge comes down
  for (let y = moat.y - 50; y < moat.y + 50; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const d = bank(x, y);
    if (d < 0) continue;
    const wallShadow = y < moat.y - 12;
    c.set(x, y, d < 2 ? "#4c5a48" : d < 5 ? stone[2] : d < 7 ? water[5] : d < 12 ? water[4] : water[Math.max(0, (noise(x / 26, y / 6, 8) > 0.55 ? 3 : 2) - (wallShadow ? 1 : 0))]);
  }
  for (const [x, y] of [[80, 566], [110, 572], [470, 568], [640, 560], [668, 568], [930, 570], [1180, 562]]) { c.ellipse(x, y, 9, 4, "#33603c"); c.ellipse(x, y - 1, 8, 3.3, "#6f9a55"); c.line(x, y - 1, x + 7, y - 3, water[2]); if (x % 4 === 2) flower(c, x - 2, y - 3, "#fadcea"); }
  for (let x = 10; x < MAP_WIDTH; x += 14 + next() * 40) if (Math.abs(x - 300) > 40) rock(c, x, moat.y + moat.half + 1, 3 + Math.floor(next() * 5));
  for (const [x, y, r] of [[330, 760, 7], [590, 600, 5], [1230, 540, 6], [380, 130, 6], [860, 130, 7], [20, 440, 6]]) if (bank(x, y) < -4) rock(c, x, y, r);
  castShadows(c, castleLayout);
  return c;
}

export const castleImages = (): Record<string, Canvas> => ({
  castle: grounded(castleHall(false), 205, 10),
  "castle-lit-1": grounded(castleHall(true, 0), 205, 10), "castle-lit-2": grounded(castleHall(true, 1), 205, 10), "castle-lit-3": grounded(castleHall(true, 2), 205, 10),
  gatehouse: gatehouse(false), "gatehouse-open": gatehouse(true), drawbridge: drawbridge(), "castle-wall": castleWall(),
  "guard-post": grounded(guardPost(false), 34, 5), "guard-post-lit": grounded(guardPost(true), 34, 5),
  "pigeon-house": grounded(pigeonHouse(0), 24, 5), "pigeon-house-1": grounded(pigeonHouse(1), 24, 5), "pigeon-house-2": grounded(pigeonHouse(2), 24, 5),
  chests: grounded(chests(false), 76, 5), "chests-open": grounded(chests(true), 76, 5),
  "castle-kitchen": grounded(kitchen(false), 66, 8), "castle-kitchen-lit": grounded(kitchen(true), 66, 8),
  "torch-1": torch(1), "torch-2": torch(2), "torch-3": torch(3), carpet: carpet(),
  "knight-statue": statue(), target: target(), "rose-bush": roseBush(),
});
