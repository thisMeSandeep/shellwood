import { minesLayout, mountainFoot, mountainHeight, seaDepth } from "../../src/content/mines/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, rock } from "./nature.ts";
import { INK, brick, gold, orangeRoof, tealRoof, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const heath = ["#56704f", "#66805a", "#789167", "#8ca577", "#a9bd90"];
const cliff = ["#3b3450", "#524966", "#6b6180", "#867c98", "#a49ab0", "#c5bccb"];
const slab = ["#4f4558", "#786c80", "#948899", "#aba0ad", "#c6bdc6"];
const sea = ["#1f5f7e", "#28718e", "#33859c", "#4a9dab", "#79c0bf", "#e2f4ec"];
const steel = ["#47525c", "#65737e", "#8796a0", "#abb8bf", "#d3dcdf"];
const copper = ["#6e3a1e", "#9a5228", "#c47038", "#dd8f50", "#f0b67c"];
const DARK = ["#1f1a2b", "#2b2438", "#3b3349"], RED = "#d9404c", GREEN = "#7ed957", CREAM = "#fbf3df", COAL = ["#25232c", "#3a3843", "#5b5966"];
const teal = ["#1d5f6b", "#2b8d96", "#4cc2c0", "#8ff0e2", "#e4fffa"], pink = ["#6b2a66", "#9b3f8f", "#cf69bd", "#f3a5de", "#ffe6fa"], dull = ["#4a4658", "#625e70", "#7e7a8b", "#9a96a5", "#b8b4c0"];

const middle = (c: Canvas) => ({ cx: Math.floor(c.width / 2), base: c.height - 6 });

function gear(c: Canvas, x: number, y: number, r: number, turn: number, ramp = copper): void {
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + turn; c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.6, 2.6, INK); c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.7, 1.7, ramp[2]); }
  c.ellipse(x, y, r, r, INK); c.ellipse(x, y, r - 1, r - 1, (px, py) => ramp[px + py < x + y - r * 0.4 ? 3 : 2]); c.ellipse(x, y, r * 0.3, r * 0.3, INK);
}
const bulb = (c: Canvas, x: number, y: number, color: string) => { c.ellipse(x, y, 4, 4, INK); c.ellipse(x, y, 3, 3, color); c.set(x - 1, y - 1, "#fffbe0"); };
/** A painted machine body with rivets. */
function metal(c: Canvas, x: number, y: number, w: number, h: number, ramp = tealRoof): void {
  c.box(x, y, w, h, (px, py) => ramp[py < y + 3 ? 4 : px < x + 4 ? 3 : px > x + w - 6 ? 1 : 2], INK);
  for (const [px, py] of [[x + 3, y + 4], [x + w - 5, y + 4], [x + 3, y + h - 5], [x + w - 5, y + h - 5]]) c.rect(px, py, 2, 2, ramp[0]);
}
function minerLamp(c: Canvas, x: number, y: number, on: boolean): void {
  c.line(x, y - 9, x, y - 5, INK); c.box(x - 4, y - 5, 9, 11, on ? window[2] : DARK[2], INK); if (on) c.rect(x - 1, y - 2, 3, 5, window[3]); c.rect(x - 5, y - 6, 11, 2, steel[1]);
}
const beam = (c: Canvas, x: number, y: number, w: number, h: number) => c.box(x, y, w, h, (px, py) => wood[(w > h ? py - y : px - x) < 3 ? 5 : hash(px >> 2, py >> 2, 3) > 0.85 ? 3 : 4], INK);
/** A round stone, lit from the upper left. */
const boulder = (c: Canvas, x: number, y: number, r: number, ramp = cliff) => { c.ellipse(x, y, r + 1, r * 0.8 + 1, INK); c.ellipse(x, y, r, r * 0.8, (px, py) => { const light = (x - px) / r + ((y - py) / r) * 1.5; return ramp[light > 0.9 ? 5 : light > 0.2 ? 4 : light > -0.7 ? 3 : 2] ?? ramp.at(-1)!; }); };

/** state 0: an old, empty board. 1 and 2: a glass tube shows how full the mine is. */
function spaceBoard(state: number): Canvas {
  const c = new Canvas(136, 118), { cx, base } = middle(c), on = state > 0;
  for (const x of [cx - 46, cx + 40]) beam(c, x, base - 88, 8, 88);
  c.box(cx - 56, base - 86, 113, 58, (x, y) => ((y - base) % 14 === 0 ? wood[2] : hash(x >> 3, y, 4) > 0.9 ? wood[3] : wood[4]), INK); c.box(cx - 51, base - 81, 103, 48, on ? "#2f4a45" : "#3b3f45", wood[2]);
  // A small roof
  c.polygon([[cx - 64, base - 86], [cx - 54, base - 104], [cx + 55, base - 104], [cx + 65, base - 86]], (x, y) => ((base - y) % 6 === 0 ? orangeRoof[0] : orangeRoof[y < base - 98 ? 4 : x > cx + 30 ? 2 : 3])); c.rect(cx - 64, base - 87, 129, 2, INK);
  // The disk, and a tube that fills up
  c.ellipse(cx - 32, base - 57, 15, 15, INK); c.ellipse(cx - 32, base - 57, 14, 14, (x, y) => (on && Math.atan2(y - base + 57, x - cx + 32) > -Math.PI / 2 - 0.55 && Math.atan2(y - base + 57, x - cx + 32) < -Math.PI / 2 ? GREEN : on ? RED : steel[1])); c.ellipse(cx - 32, base - 57, 5, 5, INK); c.ellipse(cx - 32, base - 57, 3, 3, steel[3]);
  c.box(cx - 10, base - 68, 56, 13, on ? "#d9efe9" : steel[0], INK); if (on) { c.rect(cx - 8, base - 66, 48, 9, (_, y) => (y < base - 63 ? "#ff8a7a" : RED)); c.rect(cx - 6, base - 65, 40, 1, "#ffd0c8"); }
  for (let i = 0; i < 5; i++) c.rect(cx - 9 + i * 13, base - 53, 1, 3, CREAM);
  if (on) { c.rect(cx - 8, base - 46, 20, 2, CREAM); c.rect(cx - 8, base - 42, 30, 2, CREAM); bulb(c, cx + 40, base - 43, state === 1 ? "#ff6a5a" : "#7a2a2a"); }
  else { c.line(cx - 6, base - 46, cx + 12, base - 43, "#7d8288"); c.line(cx + 20, base - 41, cx + 30, base - 46, "#7d8288"); }
  minerLamp(c, cx - 52, base - 74, on); minerLamp(c, cx + 53, base - 74, on);
  c.outline(INK);
  return c;
}

/** state 0: full of dust and stones. 1 and 2: open, with rails and lamps. */
function tunnel(state: number): Canvas {
  const c = new Canvas(164, 142), { cx, base } = middle(c), on = state > 0;
  // A frame of rock around the mouth
  for (const [x, y, r] of [[-62, 12, 15], [-66, 38, 15], [-60, 64, 16], [-46, 90, 17], [-20, 106, 18], [12, 108, 18], [42, 94, 18], [60, 68, 16], [66, 40, 15], [62, 13, 15]]) boulder(c, cx + x, base - y, r);
  c.ellipse(cx, base - 50, 50, 50, DARK[0]); c.rect(cx - 50, base - 50, 101, 51, DARK[0]);
  c.ellipse(cx, base - 46, 36, 38, on ? "#4a3547" : DARK[1]); c.rect(cx - 36, base - 46, 73, 46, on ? "#4a3547" : DARK[1]);
  if (on) { c.ellipse(cx, base - 40, 25, 27, state === 1 ? "#7d5548" : "#744e45"); c.rect(cx - 25, base - 40, 51, 40, state === 1 ? "#7d5548" : "#744e45"); c.ellipse(cx, base - 32, 13, 16, "#b57a50"); c.rect(cx - 13, base - 32, 27, 32, "#b57a50"); }
  c.polygon([[cx - 46, base], [cx - 14, base - 14], [cx + 14, base - 14], [cx + 46, base]], on ? "#8c7468" : "#3f3644");
  if (on) { for (let i = 0; i < 5; i++) c.rect(cx - 25 + i * 3, base - 2 - i * 3, 51 - i * 6, 2, wood[2]); for (const s of [-1, 1]) c.line(cx + s * 20, base, cx + s * 7, base - 14, steel[3], 2); }
  // The wooden frame
  beam(c, cx - 52, base - 78, 10, 78); beam(c, cx + 43, base - 78, 10, 78); beam(c, cx - 60, base - 90, 121, 13);
  c.line(cx - 42, base - 60, cx - 28, base - 76, INK, 5); c.line(cx - 42, base - 60, cx - 28, base - 76, wood[4], 3); c.line(cx + 42, base - 60, cx + 28, base - 76, INK, 5); c.line(cx + 42, base - 60, cx + 28, base - 76, wood[3], 3);
  if (!on) {
    for (const [x, y, r] of [[-30, 10, 12], [-8, 9, 13], [18, 11, 14], [36, 7, 9], [-18, 27, 12], [6, 29, 13], [26, 28, 10], [-4, 45, 10]]) boulder(c, cx + x, base - y, r, ["#4a4148", "#5f555b", "#776b70", "#92868a", "#b0a4a4", "#c9bebc"]);
    c.line(cx - 38, base - 52, cx + 40, base - 38, INK, 7); c.line(cx - 38, base - 52, cx + 40, base - 38, wood[3], 5); // a plank across the mouth
  }
  minerLamp(c, cx - 22, base - 67, on); minerLamp(c, cx + 22, base - 67, on);
  c.outline(INK);
  return c;
}

/** turn 0: asleep. 1 to 3: the great drill turns, and stones fly. */
function drill(turn: number): Canvas {
  const c = new Canvas(168, 132), { cx, base } = middle(c), on = turn > 0;
  // Tracks
  c.box(cx - 62, base - 20, 88, 20, steel[0], INK); for (let i = 0; i < 6; i++) { c.ellipse(cx - 53 + i * 14, base - 10, 6, 6, INK); c.ellipse(cx - 53 + i * 14, base - 10, 4.5, 4.5, steel[2]); c.ellipse(cx - 53 + i * 14, base - 10, 1.5, 1.5, INK); }
  for (let i = 0; i < 11; i++) { c.rect(cx - 61 + i * 8 + turn * 2, base - 21, 4, 3, steel[1]); c.rect(cx - 61 + i * 8 + turn * 2, base - 2, 4, 2, steel[1]); }
  metal(c, cx - 58, base - 58, 74, 38, ["#8a5a12", "#c08422", "#e8ac38", "#f5c75c", "#fde296"]);
  for (let i = 0; i < 5; i++) c.polygon([[cx - 54 + i * 14, base - 25], [cx - 47 + i * 14, base - 25], [cx - 42 + i * 14, base - 32], [cx - 49 + i * 14, base - 32]], INK);
  // Cabin and chimney
  c.box(cx - 54, base - 92, 36, 35, ["#e8ac38"][0], INK); c.box(cx - 49, base - 87, 26, 20, on ? window[2] : DARK[2], INK); if (on) c.rect(cx - 47, base - 85, 9, 8, window[3]); c.rect(cx - 58, base - 96, 44, 5, INK); c.rect(cx - 57, base - 95, 42, 3, orangeRoof[2]);
  metal(c, cx - 8, base - 82, 9, 25, steel); if (on) for (let i = 0; i < 3; i++) c.ellipse(cx - 3 - i * 5, base - 88 - i * 7 - turn, 4 + i * 1.6, 3 + i, "#d9d2dc", 0.7 - i * 0.18);
  gear(c, cx + 2, base - 40, 10, turn * 0.32, steel); bulb(c, cx - 36, base - 40, on ? GREEN : "#55606a");
  // The big screw points to the right
  metal(c, cx + 14, base - 62, 12, 44, steel);
  const tip = cx + 76;
  c.polygon([[cx + 25, base - 66], [tip, base - 40], [cx + 25, base - 14]], INK); c.polygon([[cx + 26, base - 63], [tip - 3, base - 40], [cx + 26, base - 17]], (_, y) => steel[y < base - 48 ? 4 : y < base - 34 ? 3 : 1]);
  for (let k = 0; k < 5; k++) { const x = cx + 28 + ((k * 10 + turn * 3.4) % 48), half = Math.max(1, (24 * (tip - 3 - x)) / 48); c.line(x, base - 40 - half, x + 6, base - 40 + half * 0.86, steel[0], 2); }
  if (on) for (let i = 0; i < 8; i++) { const a = hash(i, turn, 5) * 5 - 2.5, far = 6 + hash(i, turn, 6) * 14; c.rect(tip - 2 + Math.cos(a) * far * 0.4, base - 40 + Math.sin(a) * far, 3, 3, cliff[3 + (i % 3)]); }
  c.outline(INK);
  return c;
}

/** step 0: cold. 1 to 3: the press goes down, and the coal becomes small. */
function coalPress(step: number): Canvas {
  const c = new Canvas(150, 138), { cx, base } = middle(c), on = step > 0, down = [0, 0, 8, 16][step];
  metal(c, cx - 50, base - 22, 101, 22, brick); for (const x of [cx - 46, cx + 33]) metal(c, x, base - 96, 14, 76);
  // A chimney, a pressure meter and the heavy head
  metal(c, cx + 46, base - 106, 11, 86, steel); c.rect(cx + 44, base - 108, 15, 4, INK);
  metal(c, cx - 54, base - 112, 100, 20, tealRoof); gear(c, cx - 38, base - 102, 8, step * 0.3); gear(c, cx + 30, base - 102, 8, -step * 0.3);
  c.ellipse(cx - 4, base - 102, 8, 8, INK); c.ellipse(cx - 4, base - 102, 7, 7, CREAM); c.line(cx - 4, base - 102, cx - 4 + (on ? step * 2 : -4), base - 102 - (on ? 4 : -1), RED, 2);
  c.box(cx - 8, base - 92, 9, 18 + down, steel[3], INK); c.rect(cx - 6, base - 91, 2, 16 + down, steel[4]); metal(c, cx - 28, base - 76 + down, 50, 15, copper);
  if (!on) { c.line(cx + 22, base - 90, cx + 32, base - 78, "#d8dee0"); c.line(cx + 32, base - 90, cx + 24, base - 82, "#d8dee0"); }
  // Loose coal, or neat black blocks
  const top = base - 61 + down;
  if (!on) for (let i = 0; i < 16; i++) { const x = cx - 24 + hash(i, 1, 7) * 42, y = base - 26 - hash(i, 2, 7) * 9; c.ellipse(x, y, 4, 3.4, COAL[0]); c.ellipse(x - 1, y - 1, 2, 1.6, COAL[2]); }
  else { c.box(cx - 24, top + 1, 42, base - 23 - top, (x, y) => COAL[y < top + 4 ? 2 : (x - cx + 24) % 14 === 0 ? 0 : 1], INK); if (step === 3) for (const s of [-1, 1]) c.ellipse(cx - 3 + s * 32, base - 28, 6, 4, "#e6dfe6", 0.7); }
  for (let i = 0; i < (on ? 4 : 1); i++) { const x = cx - 68 + (i % 2) * 11, y = base - 9 - Math.floor(i / 2) * 9; c.box(x, y, 11, 9, COAL[1], INK); c.rect(x + 1, y + 1, 9, 2, COAL[2]); }
  c.box(cx - 40, base - 16, 24, 11, on ? "#ff9a3c" : DARK[1], INK); if (on) for (let i = 0; i < 4; i++) c.rect(cx - 38 + i * 6, base - 12 - ((i + step) % 3), 3, 6, window[2]);
  bulb(c, cx + 18, base - 11, on ? GREEN : "#55606a"); bulb(c, cx + 30, base - 11, on ? window[2] : "#55606a");
  c.outline(INK);
  return c;
}

/** state 0: closed. 1 and 2: open, with the old map and some gold. */
function oldChest(state: number): Canvas {
  const c = new Canvas(116, 100), { cx, base } = middle(c), on = state > 0;
  const plank = (x: number, y: number) => ((y - base) % 9 === 0 ? wood[1] : x > cx + 30 ? wood[2] : hash(x >> 2, y, 5) > 0.88 ? wood[2] : wood[3]);
  if (on) {
    c.polygon([[cx - 42, base - 38], [cx - 38, base - 76], [cx + 39, base - 76], [cx + 43, base - 38]], INK); c.polygon([[cx - 39, base - 38], [cx - 35, base - 73], [cx + 36, base - 73], [cx + 40, base - 38]], wood[1]); c.rect(cx - 38, base - 78, 77, 6, plank);
    c.ellipse(cx, base - 44, 33, 22, state === 1 ? "#ffe9a0" : "#ffdf82", 0.4);
    for (let i = 0; i < 13; i++) c.ellipse(cx - 30 + i * 5, base - 39 - (i % 3) * 2, 4, 3, i % 2 ? gold[4] : gold[3]);
    // The map
    c.polygon([[cx - 20, base - 42], [cx - 17, base - 68], [cx + 20, base - 72], [cx + 22, base - 44]], INK); c.polygon([[cx - 18, base - 43], [cx - 15, base - 66], [cx + 18, base - 70], [cx + 20, base - 45]], "#f1dfb4");
    for (let i = 0; i < 6; i++) c.rect(cx - 11 + i * 4, base - 50 - ((i * 5) % 9), 2, 2, "#9a6a3c"); c.line(cx + 10, base - 64, cx + 15, base - 59, RED, 2); c.line(cx + 15, base - 64, cx + 10, base - 59, RED, 2);
  }
  c.box(cx - 42, base - 38, 85, 38, plank, INK); c.rect(cx - 41, base - 37, 83, 2, wood[5]);
  if (!on) { for (let y = base - 62; y <= base - 38; y++) { const w = 38 + Math.sqrt(1 - ((base - 38 - y) / 25) ** 2) * 5; c.rect(cx - w, y, w * 2 + 1, 1, (x) => (y === base - 62 || x <= cx - w + 1 || x >= cx + w ? INK : y < base - 57 ? wood[5] : plank(x, y))); } c.rect(cx - 43, base - 39, 87, 2, INK); }
  for (const x of [cx - 34, cx + 27]) c.box(x, base - (on ? 38 : 60), 8, on ? 38 : 60, (px) => steel[px < x + 3 ? 3 : 1], INK);
  c.box(cx - 7, base - 43, 15, 16, gold[on ? 4 : 2], INK); c.ellipse(cx, base - 37, 2, 2, INK); c.rect(cx, base - 36, 1, 5, INK);
  if (!on) { c.ellipse(cx + 20, base - 61, 7, 2.6, "#6d8a4a"); c.ellipse(cx - 18, base - 60, 5, 2, "#6d8a4a"); } // moss
  c.outline(INK);
  if (on) for (const [x, y] of state === 1 ? [[-46, -74], [40, -84], [2, -88]] : [[-30, -86], [48, -62], [20, -90]]) { c.rect(cx + x, base + y - 2, 1, 5, "#fff6c8"); c.rect(cx + x - 2, base + y, 5, 1, "#fff6c8"); }
  return c;
}

/** The cart for the museum: loose tools, or everything packed under a cover. */
function mineCart(full: boolean): Canvas {
  const c = new Canvas(128, 100), { cx, base } = middle(c);
  if (full) {
    c.ellipse(cx, base - 44, 41, 27, INK); c.ellipse(cx, base - 44, 40, 26, (x, y) => ((x - cx) / 40 + (y - base + 44) / 26 < -0.5 ? "#e6c98e" : x > cx + 20 ? "#b08a50" : "#cfac6c"));
    for (const x of [cx - 20, cx + 16]) c.line(x, base - 67, x + (x < cx ? -5 : 5), base - 40, wood[1], 3); c.line(cx - 39, base - 48, cx + 39, base - 48, wood[1], 2);
    c.box(cx - 9, base - 64, 20, 14, CREAM, INK); c.rect(cx - 6, base - 60, 14, 2, RED); c.rect(cx - 6, base - 56, 9, 2, "#8a7a68");
  } else {
    c.line(cx - 22, base - 38, cx - 34, base - 74, INK, 5); c.line(cx - 22, base - 38, cx - 34, base - 74, wood[4], 3); c.polygon([[cx - 46, base - 72], [cx - 33, base - 80], [cx - 20, base - 75], [cx - 33, base - 73]], steel[3]); // a pickaxe
    c.line(cx + 8, base - 38, cx + 20, base - 66, INK, 5); c.line(cx + 8, base - 38, cx + 20, base - 66, "#a63d2e", 3); c.box(cx + 12, base - 74, 18, 10, steel[2], INK); c.ellipse(cx - 4, base - 42, 11, 9, INK); c.ellipse(cx - 4, base - 42, 10, 8, "#c9a468"); c.ellipse(cx - 4, base - 42, 5, 4, wood[2]);
  }
  c.polygon([[cx - 48, base - 42], [cx + 49, base - 42], [cx + 38, base - 10], [cx - 37, base - 10]], INK); c.polygon([[cx - 45, base - 40], [cx + 46, base - 40], [cx + 36, base - 12], [cx - 35, base - 12]], (x, y) => steel[y < base - 36 ? 4 : x < cx - 26 ? 3 : x > cx + 22 ? 1 : 2]);
  for (const x of [cx - 24, cx, cx + 24]) c.rect(x, base - 36, 2, 24, steel[0]); for (let i = 0; i < 6; i++) c.rect(cx - 38 + i * 15, base - 34, 2, 2, steel[0]);
  for (const x of [cx - 22, cx + 23]) { c.ellipse(x, base - 7, 9, 9, INK); c.ellipse(x, base - 7, 7.5, 7.5, steel[1]); c.ellipse(x, base - 7, 3, 3, steel[4]); }
  if (!full) { c.line(cx + 46, base - 2, cx + 60, base - 5, wood[4], 3); c.box(cx + 52, base - 9, 7, 7, steel[2], INK); } // a hammer fell down
  c.outline(INK);
  return c;
}

/** The tower of the lift. turn 0: everything stands still. 1 to 4: the wheel turns. */
function mineLift(turn: number): Canvas {
  const c = new Canvas(260, 296), { cx, base } = middle(c), on = turn > 0, wheel = base - 244;
  // Four long legs, with crosses between them
  const half = (y: number) => 26 + ((y - (base - 226)) / 226) * 34;
  for (let k = 0; k < 4; k++) { const y1 = base - 222 + k * 36, y2 = y1 + 36; for (const s of [-1, 1]) { c.line(cx + s * half(y1), y1, cx - s * half(y2), y2, INK, 5); c.line(cx + s * half(y1), y1, cx - s * half(y2), y2, wood[2], 3); } beam(c, Math.round(cx - half(y2)), y2 - 3, Math.round(half(y2) * 2) + 1, 7); }
  for (const s of [-1, 1]) { c.line(cx + s * 26, base - 226, cx + s * 57, base - 20, INK, 13); c.line(cx + s * 26, base - 226, cx + s * 57, base - 20, wood[s < 0 ? 5 : 3], 10); c.line(cx + s * 26 - 3, base - 226, cx + s * 57 - 3, base - 20, wood[s < 0 ? 5 : 4], 2); }
  // The wheel under its small roof
  c.ellipse(cx, wheel, 32, 32, INK); c.ellipse(cx, wheel, 30, 30, on ? RED : "#8d5a56"); c.ellipse(cx, wheel, 25, 25, INK); c.ellipse(cx, wheel, 24, 24, on ? "#8fc3cc" : "#6f8790");
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + (turn * Math.PI) / 16; c.line(cx, wheel, cx + Math.cos(a) * 25, wheel + Math.sin(a) * 25, INK, 4); c.line(cx, wheel, cx + Math.cos(a) * 25, wheel + Math.sin(a) * 25, k === 0 && on ? window[2] : steel[3], 2); }
  c.ellipse(cx, wheel, 6, 6, INK); c.ellipse(cx, wheel, 4.5, 4.5, gold[4]);
  for (const s of [-1, 1]) beam(c, cx + s * 34 - 4, wheel - 6, 9, 30); beam(c, cx - 42, wheel + 22, 85, 9);
  c.polygon([[cx - 48, wheel - 22], [cx, wheel - 44], [cx + 49, wheel - 22]], INK); c.polygon([[cx - 44, wheel - 24], [cx, wheel - 42], [cx + 45, wheel - 24]], (x, y) => ((wheel - y) % 6 === 0 ? tealRoof[0] : tealRoof[x < cx ? 3 : 2])); c.rect(cx - 50, wheel - 23, 101, 4, INK);
  // The rope and the cage
  c.rect(cx + 29, wheel, 2, 100, INK); c.rect(cx - 30, wheel, 2, 214, INK); c.rect(cx, base - 200, 2, 112, INK);
  // The house around the shaft
  const wall = (x: number, y: number) => { const row = Math.floor((base - y) / 8); return (base - y) % 8 === 0 || (x + (row % 2) * 8) % 16 === 0 ? cliff[1] : cliff[hash((x + (row % 2) * 8) >> 4, row, 8) > 0.6 ? 4 : 3]; };
  c.box(cx - 92, base - 74, 185, 74, wall, INK);
  c.polygon([[cx - 104, base - 72], [cx - 84, base - 104], [cx + 85, base - 104], [cx + 105, base - 72]], INK); c.polygon([[cx - 100, base - 74], [cx - 82, base - 102], [cx + 83, base - 102], [cx + 101, base - 74]], (x, y) => { const row = Math.floor((base - y) / 7); return (base - y) % 7 === 0 || (x + (row % 2) * 6) % 12 === 0 ? tealRoof[0] : tealRoof[y < base - 96 ? 4 : x > cx + 60 ? 2 : 3]; });
  c.box(cx - 105, base - 76, 211, 6, wood[4], INK);
  for (const s of [-1, 1]) { const x = cx + s * 64; c.box(x - 13, base - 54, 27, 30, CREAM, INK); c.rect(x - 10, base - 51, 21, 24, (px, py) => (on ? window[py < base - 43 ? 3 : px < x ? 2 : 1] : DARK[py < base - 46 ? 2 : 1])); c.rect(x, base - 51, 1, 24, INK); c.rect(x - 10, base - 40, 21, 1, INK); }
  // The gate of the shaft: closed bars, or the lit cage
  c.box(cx - 34, base - 66, 69, 66, wood[2], INK); c.box(cx - 28, base - 60, 57, 60, on ? "#b57a50" : DARK[0], INK);
  if (on) { c.box(cx - 21, base - 54, 43, 52, "#ffdf82", INK); c.box(cx - 17, base - 50, 35, 44, "#fbeeb4", gold[2]); for (const x of [cx - 10, cx, cx + 10]) c.rect(x, base - 50, 1, 44, gold[2]); c.rect(cx - 21, base - 26, 43, 3, steel[2]); }
  else { for (let x = cx - 24; x <= cx + 24; x += 8) c.rect(x, base - 59, 3, 59, steel[1]); c.rect(cx - 27, base - 34, 55, 4, steel[2]); c.box(cx - 6, base - 38, 13, 12, gold[2], INK); c.rect(cx, base - 34, 1, 4, INK); }
  minerLamp(c, cx - 42, base - 52, on); minerLamp(c, cx + 42, base - 52, on);
  c.outline(INK);
  if (on) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = cx + s * (36 + i * 11), y = wheel + 26 + i * 25 + Math.sin(i) * 3; bulb(c, x, y, (i + turn) % 3 === 0 ? window[3] : [RED, "#4cc2c0", window[2]][i % 3]); }
  return c;
}

/** A group of crystals. step null: no light in them. */
function crystal(ramp: string[], step: number | null, seed: number): Canvas {
  const c = new Canvas(80, 74), { cx, base } = middle(c), colors = step === null ? dull : ramp;
  const spikes = seed ? [[-17, 20, -7, 6], [15, 25, 6, 7], [-6, 45, -3, 8], [6, 34, 3, 7], [-1, 16, 0, 6]] : [[-18, 26, -8, 7], [17, 19, 7, 6], [5, 48, 3, 8], [-7, 33, -4, 7], [2, 15, 0, 6]];
  for (const [x, h, lean, w] of spikes) {
    const l = cx + x, top = base - h;
    c.polygon([[l - w, base - 2], [l - w + lean, top + 8], [l + lean, top], [l + w + lean, top + 8], [l + w, base - 2]], INK);
    c.polygon([[l - w + 2, base - 3], [l - w + 2 + lean, top + 9], [l + lean, top + 2], [l + lean * 0.6, base - 3]], colors[3]); c.polygon([[l + lean * 0.6, base - 3], [l + lean, top + 2], [l + w - 2 + lean, top + 9], [l + w - 2, base - 3]], colors[1]);
    c.line(l + lean * 0.6, base - 4, l + lean, top + 3, colors[2], 2); c.line(l - w + 3 + lean, top + 10, l - w + 3 + lean * 0.4, base - h * 0.45, colors[4]);
  }
  for (const [x, r] of [[-22, 6], [-10, 5], [11, 6], [23, 5]]) boulder(c, cx + x, base - 2, r);
  c.outline(INK);
  if (step !== null) for (const [x, y] of step === 1 ? [[-24, -40], [22, -50]] : [[14, -58], [-14, -54], [28, -30]]) { c.rect(cx + x, base + y - 2, 1, 5, ramp[4]); c.rect(cx + x - 2, base + y, 5, 1, ramp[4]); }
  return c;
}

export function minesGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT), next = random(88);
  const depth = (x: number, y: number) => seaDepth(x, y) + (noise(x / 13, y / 10, 101) - 0.5) * 15;
  const foot = (x: number) => mountainFoot(x) + (noise(x / 9, 1, 102) - 0.5) * 7, ridge = (x: number) => mountainFoot(x) - mountainHeight(x) + (noise(x / 12, 2, 103) - 0.5) * 9 * Math.min(1, mountainHeight(x) / 60);
  const onFace = (x: number, y: number) => mountainHeight(x) > 8 && y > ridge(x) && y < foot(x);
  const onTop = (x: number, y: number) => mountainHeight(x) > 8 && y <= ridge(x);
  // Bare ground around the places where people work
  const yards = [[306, 616, 88, 30], [332, 392, 92, 30], [552, 412, 104, 34], [590, 642, 98, 34], [800, 640, 82, 30], [1040, 560, 88, 34], [850, 402, 150, 36]];
  const yard = (x: number, y: number) => Math.max(...yards.map(([px, py, rx, ry]) => 1 - Math.abs((x - px) / rx) ** 3 - Math.abs((y - py) / ry) ** 3)) + (noise(x / 13, y / 8, 104) - 0.5) * 0.45;
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const d = depth(x, y);
    if (d > 0) {
      const wave = noise(x / 34, y / 6, 105), far = d / 170 + (noise(x / 60, y / 26, 106) - 0.5) * 0.25;
      let color = sea[far > 0.62 ? 0 : far > 0.3 ? 1 : far > 0.1 ? 2 : 3];
      if (wave > 0.78) color = sea[far > 0.62 ? 1 : far > 0.3 ? 2 : 3];
      if (d < 12) color = sea[4]; if (d < 4 || (d > 8 && d < 10 && noise(x / 11, y / 9, 107) > 0.45)) color = sea[5];
      c.set(x, y, color);
      continue;
    }
    // Rocks all around the island
    if (-d < 15 + noise(x / 18, y / 18, 108) * 16) { const n = noise(x / 10, y / 6, 109); c.set(x, y, -d < 4 ? cliff[0] : cliff[n > 0.66 ? 5 : n > 0.44 ? 4 : n > 0.26 ? 3 : 2]); continue; }
    if (onFace(x, y)) {
      const t = (foot(x) - y) / (foot(x) - ridge(x)), column = x + noise(y / 21, x / 60, 110) * 22, facet = noise(column / 19, y / 46, 111), crack = Math.abs(noise(column / 15, y / 80, 112) - 0.5);
      const shade = 1.2 + t * 1.7 + (facet - 0.5) * 3.4;
      c.set(x, y, y < ridge(x) + 3 ? cliff[5] : crack < 0.018 ? cliff[0] : cliff[Math.max(1, Math.min(4, Math.round(shade)))]);
      if (t < 0.05) c.set(x, y, cliff[0]);
      continue;
    }
    const n = noise(x / 90, y / 46, 113) * 0.6 + noise(x / 24, y / 14, 114) * 0.28 + noise(x / 5, y / 3, 115) * 0.12;
    c.set(x, y, heath[n < 0.4 ? 1 : n > 0.62 ? 3 : 2]);
    if (onTop(x, y) && noise(x / 26, y / 12, 116) > 0.6) c.set(x, y, cliff[noise(x / 7, y / 4, 117) > 0.5 ? 5 : 4]);
    const g = onTop(x, y) ? 0 : yard(x, y);
    if (g > 0) c.set(x, y, g < 0.08 ? slab[1] : hash(x >> 2, y >> 1, 118) > 0.86 ? slab[4] : slab[noise(x / 30, y / 16, 119) > 0.5 ? 3 : 2]);
    // The shadow of the mountain
    if (!onTop(x, y) && mountainHeight(x) > 8 && y < foot(x) + 9) c.set(x, y, cliff[0], 0.35);
  }
  const grassy = (x: number, y: number) => depth(x, y) < -34 && !onFace(x, y) && (onTop(x, y) || (yard(x, y) < -0.05 && y > foot(x) + 6));
  for (let i = 0; i < 1300; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? heath[0] : heath[4];
    if (grassy(x, y)) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); }
  }
  // Heather
  for (let i = 0; i < 120; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, petal = ["#c77fc0", "#a86bb0", "#e6b8dd"][Math.floor(next() * 3)];
    for (let k = 0; k < 9; k++) { const fx = x + (next() - 0.5) * 32, fy = y + (next() - 0.5) * 16; if (grassy(fx, fy)) { if (k % 4 === 0) flower(c, fx, fy, petal); else { c.rect(fx, fy, 2, 2, petal); c.set(fx, fy + 2, heath[0]); } } }
  }
  for (let i = 0; i < 90; i++) { const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT; if (grassy(x, y) && yard(x, y) < -0.4) rock(c, x, y, 3 + Math.floor(next() * 5)); }
  // Rocks in the water
  for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2 + next() * 0.1; for (let r = 260; r < 640; r += 3) { const x = 660 + Math.cos(a) * r, y = 430 + Math.sin(a) * r; if (depth(x, y) < 4 + next() * 8) continue; if (x > 230 || Math.abs(y - 650) > 66) rock(c, x, y, 4 + Math.floor(next() * 7)); break; } }
  drawPath(c, smoothPath(minesLayout.exitPath), 120, slab);
  drawPath(c, mainPath(minesLayout), 121, ["#5f4c46", "#8f7a70", "#ab9688", "#bfac9c", "#d6c7b7"]);
  // Rails from the lift to the cart
  const rails = smoothPath([{ x: 950, y: 380 }, { x: 1010, y: 400 }, { x: 1078, y: 450 }, { x: 1080, y: 510 }, { x: 1040, y: 541 }, { x: 984, y: 543 }]);
  rails.forEach((p, i) => { if (i % 6) return; const q = rails[Math.min(i + 2, rails.length - 1)], b = rails[Math.max(0, i - 2)], l = Math.hypot(q.x - b.x, q.y - b.y) || 1, nx = -(q.y - b.y) / l, ny = (q.x - b.x) / l; c.line(p.x - nx * 11, p.y - ny * 9, p.x + nx * 11, p.y + ny * 9, wood[1], 4); c.line(p.x - nx * 10, p.y - ny * 8, p.x + nx * 10, p.y + ny * 8, wood[3], 2); });
  for (const s of [-1, 1]) for (let i = 1; i < rails.length; i++) { const a = rails[i - 1], b = rails[i], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l; c.line(a.x + nx * s * 7, a.y + ny * s * 6 + 1, b.x + nx * s * 7, b.y + ny * s * 6 + 1, INK, 2); c.line(a.x + nx * s * 7, a.y + ny * s * 6, b.x + nx * s * 7, b.y + ny * s * 6, steel[3], 1); }
  // The pier
  for (const x of [58, 106, 154]) for (const y of [624, 678]) { c.rect(x, y, 6, 14, wood[0]); c.ellipse(x + 3, y + 14, 6, 2, sea[5]); }
  c.box(46, 628, 158, 46, (x, y) => ((x - 46) % 11 === 0 ? wood[1] : (x - 46) % 11 === 1 ? wood[5] : hash(x >> 2, y >> 1, 122) > 0.9 ? wood[3] : wood[4]), INK); c.rect(47, 670, 156, 4, wood[2]);
  for (const x of [50, 98, 146, 192]) for (const y of [618, 660]) { c.box(x, y, 7, 16, (px) => wood[px < x + 3 ? 4 : 2], INK); }
  castShadows(c, minesLayout);
  return c;
}

const numbered = (name: string, count: number, draw: (n: number) => Canvas) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`${name}-${i + 1}`, draw(i + 1)]));

export const minesImages = (): Record<string, Canvas> => ({
  "space-board": grounded(spaceBoard(0), 50, 5), ...numbered("space-board", 2, (n) => grounded(spaceBoard(n), 50, 5)),
  tunnel: grounded(tunnel(0), 66, 6), ...numbered("tunnel", 2, (n) => grounded(tunnel(n), 66, 6)),
  drill: grounded(drill(0), 64, 6), ...numbered("drill", 3, (n) => grounded(drill(n), 64, 6)),
  "coal-press": grounded(coalPress(0), 58, 6), ...numbered("coal-press", 3, (n) => grounded(coalPress(n), 58, 6)),
  "old-chest": grounded(oldChest(0), 44, 5), ...numbered("old-chest", 2, (n) => grounded(oldChest(n), 44, 5)),
  "mine-cart": grounded(mineCart(false), 44, 5), "mine-cart-full": grounded(mineCart(true), 44, 5),
  "mine-lift": grounded(mineLift(0), 98, 8), ...numbered("mine-lift", 4, (n) => grounded(mineLift(n), 98, 8)),
  "crystal-teal-dull": grounded(crystal(teal, null, 0), 26, 4), ...numbered("crystal-teal", 2, (n) => grounded(crystal(teal, n, 0), 26, 4)),
  "crystal-pink-dull": grounded(crystal(pink, null, 1), 26, 4), ...numbered("crystal-pink", 2, (n) => grounded(crystal(pink, n, 1), 26, 4)),
});
