import { factoryLayout, rails } from "../../src/content/factory/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { brickWall, door, glowingWindow, house } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, rock } from "./nature.ts";
import { INK, brick, flagstone, paleStone, stone, tealRoof, water, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const meadow = ["#6a7f43", "#7a904e", "#8b9f5a", "#9bad67", "#b2c07c"];
const yard = ["#7d5a4c", "#94705f", "#a5806d", "#b28e7a", "#c3a08b"];
const copper = ["#5f2f1c", "#8c4a28", "#b8693a", "#d98f57", "#f0b988"];
const DARK_GLASS = ["#303a4e", "#3c485f", "#4d5b74", "#6f7f96"];
const GREEN = "#7fc45a", RED = "#d9573d";
const fruits: Record<string, string[]> = { apples: ["#a8322a", "#d9503c", "#f08a6a"], pears: ["#7f8f2c", "#b3bd45", "#dbe08a"], plums: ["#46356b", "#6a529a", "#9a86c8"], cherries: ["#7a1730", "#b32545", "#e5647c"] };

function fruit(c: Canvas, x: number, y: number, kind: string): void {
  const [dark, middle, light] = fruits[kind];
  if (kind === "cherries") {
    c.line(x - 2, y - 1, x + 1, y - 6, "#5b7022"); c.line(x + 3, y - 1, x + 1, y - 6, "#5b7022");
    for (const dx of [-2, 3]) { c.ellipse(x + dx, y + 1, 2.4, 2.4, dark); c.ellipse(x + dx, y, 1.8, 1.8, middle); c.set(x + dx - 1, y - 1, light); }
    return;
  }
  if (kind === "pears") c.ellipse(x, y - 3, 2.4, 3, middle);
  c.ellipse(x, y, 4, 3.8, dark); c.ellipse(x, y - 0.5, 3.4, 3.2, middle); c.rect(x - 2, y - 2, 2, 1, light); c.rect(x, y - (kind === "pears" ? 7 : 5), 1, 2, wood[1]);
}

/** A wooden box, with its front bottom centre at x and y. */
function box(c: Canvas, x: number, y: number, w: number, h: number, kind?: string): void {
  c.box(x - w / 2, y - h, w, h, (_, py) => ((py - y + h) % 7 === 0 ? wood[1] : (py - y + h) % 7 === 1 ? wood[5] : wood[4]), INK);
  c.rect(x - w / 2 + 1, y - h + 1, 3, h - 2, wood[3]); c.rect(x + w / 2 - 4, y - h + 1, 3, h - 2, wood[2]);
  if (kind) { c.box(x - 7, y - h / 2 - 7, 14, 14, "#fbf6e6", INK); fruit(c, x, y - h / 2 + 1, kind); }
}

function gear(c: Canvas, x: number, y: number, r: number, turn: number, ramp: string[]): void {
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + turn; c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.24, r * 0.24, INK); c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.17, r * 0.17, ramp[2]); }
  c.ellipse(x, y, r, r, INK); c.ellipse(x, y, r - 1, r - 1, (px, py) => ramp[px + py < x + y - r * 0.4 ? 3 : 2]);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + turn; c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.17, r * 0.17, ramp[0]); }
  c.ellipse(x, y, r * 0.22, r * 0.22, INK);
}

/** A painted machine body, with rivets. */
function metal(c: Canvas, x: number, y: number, w: number, h: number, ramp = tealRoof): void {
  c.box(x, y, w, h, (px, py) => ramp[py < y + 3 ? 4 : px < x + 4 ? 3 : px > x + w - 6 ? 1 : 2], INK);
  for (const [px, py] of [[x + 3, y + 4], [x + w - 5, y + 4], [x + 3, y + h - 5], [x + w - 5, y + h - 5]]) c.rect(px, py, 2, 2, ramp[0]);
}

const bulb = (c: Canvas, x: number, y: number, color: string) => { c.ellipse(x, y, 4, 4, INK); c.ellipse(x, y, 3, 3, color); c.set(x - 1, y - 1, "#fffbe0"); };

function archWindow(c: Canvas, cx: number, bottom: number, half: number, h: number, lit: boolean): void {
  const glass = lit ? window : DARK_GLASS;
  const inside = (x: number, y: number, r: number) => y <= bottom && Math.abs(x - cx) <= r && (y >= bottom - h + r || Math.hypot(x - cx, y - (bottom - h + r)) <= r + 0.3);
  for (let y = bottom - h - 5; y <= bottom; y++) for (let x = cx - half - 5; x <= cx + half + 5; x++) {
    if (inside(x, y, half)) c.set(x, y, (x - cx) % 9 === 0 || (bottom - y) % 12 === 11 ? "#3a3f4a" : glass[y < bottom - h * 0.6 ? 3 : x < cx ? 2 : 1]);
    else if (inside(x, y, half + 1)) c.set(x, y, INK);
    else if (inside(x, y, half + 4)) c.set(x, y, brick[(x + y) % 5 === 0 ? 1 : 4]);
  }
  c.box(cx - half - 6, bottom + 1, half * 2 + 13, 5, paleStone[4], INK);
}

/** "stage" 0: dark, 1: the left windows are lit, 2: everything runs. */
function factoryHall(stage: 0 | 1 | 2, turn = 0): Canvas {
  const c = new Canvas(460, 336);
  const cx = 230, base = 330, half = 214, top = base - 118;
  // Chimneys stand behind the roof
  for (const [x, y] of [[304, 18], [368, 40]]) {
    for (let py = y; py < top; py++) { const r = 13 + ((py - y) / (top - y)) * 5; for (let px = Math.round(x - r); px <= x + r; px++) c.set(px, py, px === Math.round(x - r) || px >= x + r - 0.5 ? INK : py > y + 14 && py < y + 24 ? paleStone[px < x ? 4 : 2] : brickWall(px, py, px > x + r * 0.3)); }
    c.box(x - 17, y - 5, 34, 9, paleStone[3], INK); c.box(x - 9, y - 8, 18, 4, stone[0], INK);
  }
  // Four roofs like the teeth of a saw, with glass on the steep side
  const w = (half * 2 + 8) / 4;
  for (let i = 0; i < 4; i++) {
    const x = cx - half - 4 + i * w, lit = stage === 2 || (stage === 1 && i < 2);
    c.polygon([[x, top + 4], [x, top - 62], [x + 22, top - 62], [x + w, top + 4]], (px, py) => {
      const k = Math.floor((py - top + 62) / 9), at = px + (k % 2) * 6;
      return tealRoof[(py - top + 62) % 9 === 0 || at % 12 === 0 ? 0 : hash(Math.floor(at / 12), k, 21) > 0.75 ? 3 : 2];
    });
    c.box(x + 2, top - 58, 19, 58, (px, py) => ((py - top + 58) % 14 === 0 || px === Math.round(x + 11) ? "#3a3f4a" : (lit ? window : DARK_GLASS)[py < top - 36 ? 3 : px < x + 11 ? 2 : 1]), INK);
    c.line(x + 21, top - 63, x + w, top + 3, tealRoof[4], 3); c.box(x - 1, top - 66, 25, 6, tealRoof[4], INK);
  }
  // Front wall
  c.rect(cx - half, top, half * 2, 118, (x, y) => (y > base - 11 ? stone[y === base - 10 ? 4 : hash(Math.floor(x / 12), 0, 3) > 0.5 ? 2 : 3] : brickWall(x, y, y < top + 12)));
  c.box(cx - half - 5, top, half * 2 + 10, 7, paleStone[4], INK);
  for (const x of [-half, -62, 48, half - 14]) c.box(cx + x, top + 7, 14, 111, (px, py) => (px < cx + x + 4 ? brick[4] : py % 6 === 0 ? brick[1] : brick[3]), INK);
  [-170, -110, 110, 170].forEach((x, i) => archWindow(c, cx + x, base - 26, 18, 56, stage === 2 || (stage === 1 && i < 2)));
  // The gate
  const open = stage === 2;
  c.box(cx - 44, base - 78, 88, 78, paleStone[4], INK);
  c.rect(cx - 38, base - 72, 76, 72, (x, y) => (open ? window[Math.hypot(x - cx, (y - base + 34) * 1.1) < 20 ? 3 : Math.hypot(x - cx, y - base + 34) < 34 ? 2 : 1] : stone[(y - base) % 7 === 0 ? 0 : (y - base) % 7 === -6 ? 3 : 1]));
  if (open) {
    c.rect(cx - 38, base - 72, 76, 9, (_, y) => stone[(y - base) % 3 === 0 ? 0 : 2]);
    gear(c, cx - 15, base - 42, 11, turn, copper); gear(c, cx + 8, base - 48, 8, -turn, tealRoof);
    c.box(cx - 38, base - 12, 76, 5, stone[1], INK); box(c, cx - 18, base - 12, 20, 15, "cherries"); box(c, cx + 14, base - 12, 20, 15, "cherries");
  } else c.box(cx - 5, base - 9, 10, 4, stone[3], INK);
  gear(c, cx, base - 100, 13, turn, copper);
  c.outline(INK);
  return c;
}

function labelHouse(open: boolean): Canvas {
  const c = house({ half: 64, depth: 52, rise: 40, wall: 48, roof: tealRoof, walls: "brick", chimney: 34 });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  for (const x of [-42, 42]) glowingWindow(c, cx + x - 8, base - 36, 16, 14, true, open);
  door(c, cx, base, 20, 32);
  c.box(cx - 13, base - 74, 26, 20, open ? "#fbf6e6" : stone[2], INK);
  if (open) {
    fruit(c, cx, base - 62, "apples");
    c.box(cx - 5, base - 25, 10, 12, "#fbf6e6", INK); c.rect(cx - 3, base - 22, 6, 1, INK); c.rect(cx - 3, base - 19, 4, 1, INK);
    box(c, cx + 27, base + 4, 24, 18, "apples"); box(c, cx - 28, base + 4, 22, 16, "pears");
  } else c.line(cx - 9, base - 58, cx + 8, base - 70, stone[1]);
  c.outline(INK);
  return c;
}

/** Two tanks. "flow" 0: the pipe between them is missing. */
function pipes(flow: 0 | 1 | 2 | 3): Canvas {
  const c = new Canvas(168, 116);
  const base = 108;
  const tank = (cx: number) => {
    for (const x of [cx - 20, cx + 14]) c.box(x, base - 14, 6, 14, stone[1], INK);
    c.box(cx - 25, base - 72, 50, 62, (x, y) => ((base - y) % 20 === 0 ? copper[1] : copper[x < cx - 16 ? 3 : x < cx - 10 ? 4 : x < cx + 8 ? 2 : 1]), INK);
    c.ellipse(cx, base - 72, 25, 9, INK); c.ellipse(cx, base - 72, 24, 8, copper[3]); c.ellipse(cx - 5, base - 74, 13, 4, copper[4]);
    c.ellipse(cx, base - 42, 9, 9, INK); c.ellipse(cx, base - 42, 8, 8, "#fbf6e6"); c.line(cx, base - 42, cx + (flow ? 4 : -4), base - 42 + (flow ? -5 : 4), RED, 2);
  };
  tank(34); tank(134);
  const pipe = (x: number, y: number, w: number, h: number) => c.box(x, y, w, h, (px, py) => tealRoof[(w > h ? py - y : px - x) < 3 ? 4 : (w > h ? py - y : px - x) < 6 ? 3 : 1], INK);
  const joint = (x: number, y: number, w: number, h: number) => c.box(x, y, w, h, tealRoof[3], INK);
  pipe(29, base - 100, 11, 24); pipe(129, base - 100, 11, 24);
  if (flow) {
    pipe(29, base - 104, 111, 11); joint(26, base - 106, 17, 15); joint(126, base - 106, 17, 15);
    c.box(56, base - 106, 56, 15, water[1], INK); // glass, with the goods inside
    for (let k = 0; k < 4; k++) c.ellipse(63 + k * 14 + (flow - 1) * 4.6, base - 98.5, 3.6, 3.6, k % 2 ? "#f9d768" : "#f0b63c");
    c.rect(58, base - 104, 52, 2, water[5]);
    for (const x of [54, 110]) joint(x, base - 107, 5, 17);
    bulb(c, 34, base - 61, GREEN); bulb(c, 134, base - 61, GREEN);
  } else {
    pipe(29, base - 104, 20, 11); pipe(120, base - 104, 20, 11); joint(47, base - 106, 5, 15); joint(116, base - 106, 5, 15);
    pipe(66, base - 12, 38, 10); joint(63, base - 14, 5, 14); joint(102, base - 14, 5, 14); // it fell down
    bulb(c, 34, base - 61, stone[1]); bulb(c, 134, base - 61, stone[1]);
  }
  c.outline(INK);
  return c;
}

const digits: Record<string, string[]> = {
  "0": ["XXX", "X.X", "X.X", "X.X", "XXX"], "3": ["XXX", "..X", ".XX", "..X", "XXX"], "4": ["X.X", "X.X", "XXX", "..X", "..X"], "5": ["XXX", "X..", "XXX", "..X", "XXX"], "-": ["...", "...", "XXX", "...", "..."],
};

function counter(value: string): Canvas {
  const on = value !== "--", c = new Canvas(84, 108), base = 102;
  metal(c, 12, base - 74, 60, 72); c.box(8, base - 5, 68, 6, stone[1], INK);
  c.box(18, base - 66, 48, 27, "#26332f", INK);
  [...value].forEach((digit, i) => digits[digit].forEach((row, y) => [...row].forEach((dot, x) => { if (dot === "X") c.rect(24 + i * 20 + x * 5, base - 62 + y * 4, 4, 3, on ? "#fdf0a8" : "#4a5a52"); })));
  for (let i = 0; i < 3; i++) bulb(c, 26 + i * 16, base - 29, on ? [RED, "#f0b63c", GREEN][i] : stone[1]);
  c.box(22, base - 20, 40, 9, "#26332f", INK); c.box(28, base - 17, 28, 12, "#fbf6e6", INK); c.rect(31, base - 13, 14, 1, INK); c.rect(31, base - 10, 20, 1, INK);
  c.line(73, base - 36, 79, base - (on ? 24 : 54), stone[3], 3); c.ellipse(79, base - (on ? 22 : 56), 4, 4, INK); c.ellipse(79, base - (on ? 22 : 56), 3, 3, RED);
  metal(c, 24, base - 88, 36, 15, copper); c.box(38, base - 97, 8, 10, stone[3], INK);
  c.outline(INK);
  return c;
}

/** The stamp machine. step 0: asleep. 1 to 3: the stamp moves down onto a box. */
function stamper(step: 0 | 1 | 2 | 3): Canvas {
  const c = new Canvas(104, 98), cx = 52, base = 92, down = [0, 0, 5, 10][step];
  metal(c, cx - 38, base - 20, 77, 20, brick); c.box(cx - 42, base - 25, 85, 7, copper[3], INK);
  for (const x of [cx - 36, cx + 29]) metal(c, x, base - 74, 8, 50);
  metal(c, cx - 40, base - 86, 81, 17); c.rect(cx - 38, base - 84, 77, 2, tealRoof[4]);
  gear(c, cx - 22, base - 77, 7, step * 0.3, copper); bulb(c, cx + 28, base - 78, step ? GREEN : "#55606a");
  c.box(cx - 4, base - 70, 9, 8 + down, stone[3], INK); c.box(cx - 13, base - 64 + down, 27, 8, copper[2], INK); c.rect(cx - 11, base - 56 + down, 23, 3, RED);
  if (step) { box(c, cx, base - 25, 25, 18); if (step > 1) { c.ellipse(cx, base - 34, 4, 4, RED); c.ellipse(cx, base - 34, 2, 2, "#fbf3df"); } }
  else c.line(cx + 16, base - 60, cx + 26, base - 66, "#cfd8d8"); // a spider lives here
  // The paper roll that remembers every command
  c.ellipse(cx - 20, base - 13, 6, 6, INK); c.ellipse(cx - 20, base - 13, 5, 5, "#fbf3df"); c.ellipse(cx - 20, base - 13, 2, 2, copper[1]);
  c.box(cx - 15, base - 17, 32 + (step ? 6 : 0), 8, "#fbf3df", INK); for (let i = 0; i < (step ? 5 : 3); i++) c.rect(cx - 11 + i * 7, base - 14, 4, 2, "#8a7a68");
  c.outline(INK);
  return c;
}

function boxRow(sorted: boolean): Canvas {
  const c = new Canvas(182, 84), base = 78;
  const sizes: [number, number, string?][] = [[46, 50, "apples"], [38, 38, "plums"], [30, 28, "pears"], [24, 21, "cherries"]];
  if (sorted) { let x = 8; for (const [w, h, kind] of sizes) { box(c, x + w / 2, base, w, h, kind); x += w + 6; } }
  else {
    box(c, 126, base - 3, 46, 50); box(c, 60, base, 38, 38); box(c, 127, base - 53, 24, 20); box(c, 92, base + 2, 30, 28); box(c, 60, base - 38, 30, 28); box(c, 24, base, 24, 21, "cherries");
    fruit(c, 158, base - 2, "apples"); fruit(c, 168, base + 1, "pears"); fruit(c, 40, base + 1, "plums");
  }
  c.outline(INK);
  return c;
}

/** The belt. "step" 0: it stands still, with everything mixed. */
function belt(step: number): Canvas {
  const c = new Canvas(204, 70), base = 64, top = base - 30, shift = (step - 1) * 8;
  for (const x of [14, 70, 126, 182]) c.box(x, top + 10, 8, 20, stone[1], INK);
  const order = ["apples", "pears", "plums", "cherries"];
  if (step) for (let k = -1; k < 5; k++) { const x = 20 + k * 48 + shift; if (x > 14 && x < 190) box(c, x, top, 26, 20, order[((k % 4) + 4) % 4]); }
  else ["apples", "apples", "pears", "plums", "apples", "pears", "pears", "cherries", "plums", "apples", "plums", "pears", "cherries", "apples"].forEach((kind, i) => fruit(c, 16 + i * 13, top - 4 - (i % 3 === 1 ? 2 : 0), kind));
  c.box(4, top, 196, 13, (x, y) => (y < top + 4 ? ((x - shift + 480) % 12 < 2 ? stone[2] : "#4b4a50") : tealRoof[y < top + 7 ? 3 : 2]), INK);
  for (let x = 14; x < 200; x += 22) { c.ellipse(x, top + 8, 4, 4, INK); c.ellipse(x, top + 8, 3, 3, stone[3]); const a = (step / 6) * Math.PI; c.line(x - Math.cos(a) * 2, top + 8 - Math.sin(a) * 2, x + Math.cos(a) * 2, top + 8 + Math.sin(a) * 2, stone[1]); }
  c.outline(INK);
  return c;
}

/** The blade is up at 0 and 1, and down at 3. */
function cutter(step: 0 | 1 | 2 | 3): Canvas {
  const c = new Canvas(104, 112), base = 106, drop = step === 0 ? 0 : (step - 1) * 9;
  metal(c, 8, base - 26, 88, 24); c.box(4, base - 5, 96, 6, stone[1], INK);
  c.box(14, base - 32, 76, 7, stone[3], INK);
  c.rect(18, base - 35, 68, 3, "#fbf6e6"); for (const x of [40, 63]) c.rect(x, base - 35, 1, 3, INK);
  for (const x of [16, 78]) c.box(x, base - 88, 10, 57, (px) => stone[px < x + 4 ? 4 : 2], INK);
  c.box(26, base - 72 + drop, 52, 12, copper[2], INK); c.rect(27, base - 71 + drop, 50, 2, copper[4]);
  c.polygon([[28, base - 60 + drop], [76, base - 60 + drop], [76, base - 53 + drop], [28, base - 50 + drop]], (_, y) => stone[y > base - 54 + drop ? 4 : 3]);
  metal(c, 10, base - 98, 84, 14); gear(c, 52, base - 91, 10, step * 0.4, copper);
  bulb(c, 86, base - 14, step ? GREEN : stone[1]); bulb(c, 74, base - 14, step ? "#f0b63c" : stone[1]);
  if (step) for (const [x, y] of [[20, 0], [34, 2], [27, -4]]) { c.box(x, base - 12 + y, 12, 8, "#fbf6e6", INK); c.rect(x + 2, base - 9 + y, 7, 1, "#8b8374"); }
  c.outline(INK);
  return c;
}

function washer(works: boolean, step: number): Canvas {
  const c = new Canvas(104, 108), base = 102, cx = 50;
  metal(c, 14, base - 70, 72, 68, works ? tealRoof : ["#3d4346", "#565e60", "#737b7b", "#929896", "#b3b7b2"]); c.box(10, base - 5, 80, 6, stone[1], INK);
  c.ellipse(cx, base - 34, 24, 24, INK); c.ellipse(cx, base - 34, 23, 23, stone[3]); c.ellipse(cx, base - 34, 18, 18, INK);
  c.ellipse(cx, base - 34, 17, 17, (x, y) => {
    if (!works) return DARK_GLASS[x + y < cx + base - 44 ? 1 : 0];
    const a = Math.atan2(y - base + 34, x - cx) / Math.PI * 3 + Math.hypot(x - cx, y - base + 34) / 6 - step * 0.67;
    return water[a - Math.floor(a) < 0.3 ? 5 : a - Math.floor(a) < 0.6 ? 4 : 3];
  });
  if (works) ["apples", "pears", "plums"].forEach((kind, i) => { const a = (i / 3) * Math.PI * 2 + step * 0.7; fruit(c, cx + Math.cos(a) * 9, base - 33 + Math.sin(a) * 9, kind); });
  metal(c, 22, base - 84, 34, 15, copper);
  bulb(c, 78, base - 62, works ? GREEN : step === 1 ? RED : "#7a3428");
  if (works) { c.ellipse(28, base - 88, 4, 4, water[5], 0.9); c.ellipse(38, base - 92 - step, 3, 3, water[5], 0.9); c.ellipse(48, base - 88 - step * 2, 2.4, 2.4, "#ffffff", 0.9); }
  else {
    c.line(cx - 10, base - 44, cx + 3, base - 32, "#b3c0cc"); c.line(cx + 3, base - 32, cx + 1, base - 22, "#b3c0cc"); // broken glass
    c.line(86, base - 50, 94, base - 38, INK, 2); c.line(94, base - 38, 92, base - 26, INK, 2); // a loose cable
    c.ellipse(24, base + 1, 14, 3, water[4]);
  }
  c.outline(INK);
  if (!works && step === 2) for (const [x, y] of [[92, 22], [98, 26], [88, 18], [96, 15]]) { c.line(92, base - 25, x, base - y, "#fdf0a8"); c.set(x, base - y, "#f0b63c"); }
  return c;
}

function train(full: boolean): Canvas {
  const c = new Canvas(344, 96), base = 90;
  const wheel = (x: number, r: number) => { c.ellipse(x, base - r, r, r, INK); c.ellipse(x, base - r, r - 1, r - 1, RED); c.ellipse(x, base - r, r - 3, r - 3, copper[1]); c.rect(x - r + 2, base - r, r * 2 - 4, 1, copper[4]); c.rect(x, base - r * 2 + 2, 1, r * 2 - 4, copper[4]); c.ellipse(x, base - r, 2, 2, INK); };
  // Two wagons
  for (const [x, kind] of [[8, "apples"], [116, "cherries"]] as const) {
    if (full) for (let k = 0; k < 3; k++) box(c, x + 18 + k * 31, base - 34, 28, 24, k === 1 && kind === "apples" ? "plums" : kind);
    c.box(x, base - 36, 98, 23, (px, py) => ((px - x) % 14 === 0 ? wood[1] : wood[py < base - 32 ? 5 : 3]), INK); c.box(x - 2, base - 15, 102, 6, stone[1], INK);
    wheel(x + 20, 8); wheel(x + 78, 8); c.box(x + 99, base - 14, 10, 4, INK, INK);
  }
  // The engine
  metal(c, 226, base - 66, 40, 52); c.box(221, base - 72, 50, 8, copper[2], INK);
  c.box(234, base - 58, 22, 18, (x, y) => (full ? window : DARK_GLASS)[x + y < 200 + base ? 3 : 2], INK);
  c.box(266, base - 46, 56, 30, (x, y) => ((x - 266) % 18 === 0 ? copper[3] : tealRoof[y < base - 40 ? 4 : y < base - 28 ? 3 : 1]), INK);
  c.ellipse(322, base - 31, 8, 15, INK); c.ellipse(322, base - 31, 7, 14, copper[2]);
  c.box(298, base - 66, 12, 21, (x) => stone[x < 303 ? 1 : 0], INK); c.box(294, base - 72, 20, 8, copper[2], INK);
  c.ellipse(281, base - 48, 8, 7, INK); c.ellipse(281, base - 48, 7, 6, copper[3]);
  c.box(224, base - 17, 102, 7, "#4b4a50", INK); c.polygon([[324, base - 16], [340, base - 2], [324, base - 2]], RED);
  wheel(240, 11); wheel(270, 11); wheel(300, 8); c.box(238, base - 13, 36, 4, stone[4], INK);
  bulb(c, 330, base - 42, full ? "#fdf0a8" : stone[1]);
  if (full) for (let k = 0; k < 9; k++) c.polygon([[12 + k * 23, base - 66], [24 + k * 23, base - 66], [18 + k * 23, base - 57]], ["#d9573d", "#f0b63c", "#3b7f84"][k % 3]);
  if (full) c.line(8, base - 67, 222, base - 67, INK);
  c.outline(INK);
  return c;
}

function signal(go: boolean): Canvas {
  const c = new Canvas(26, 74);
  c.box(11, 26, 5, 44, stone[1], INK); c.box(6, 68, 15, 5, stone[2], INK); c.box(5, 2, 17, 28, "#3a3f4a", INK);
  bulb(c, 13, 9, go ? "#5a3a34" : "#ff6a4a"); bulb(c, 13, 21, go ? "#8fe06a" : "#3a4a34");
  c.outline(INK);
  return c;
}

function festivalLanterns(): Canvas {
  const c = new Canvas(132, 66);
  for (const x of [5, 124]) { c.box(x, 6, 4, 58, wood[3], INK); c.ellipse(x + 2, 5, 3.4, 3.4, window[1]); }
  const sag = (x: number) => 12 + Math.sin(((x - 7) / 119) * Math.PI) * 11;
  for (let x = 8; x < 125; x++) c.set(x, sag(x), INK);
  ["#e2694a", "#f0b63c", "#8f7fd0", "#f0b63c", "#e2694a"].forEach((color, i) => {
    const x = 22 + i * 22, y = sag(x) + 9;
    c.rect(x, y - 9, 1, 3, INK); c.ellipse(x, y, 7, 7, INK); c.ellipse(x, y, 6, 6, color); c.ellipse(x, y, 3, 5, "#fdf0a8"); c.rect(x - 3, y - 7, 6, 2, wood[1]); c.rect(x - 3, y + 6, 6, 2, wood[1]); c.rect(x, y + 8, 1, 4, color);
  });
  c.outline(INK);
  return c;
}

function coal(): Canvas {
  const c = new Canvas(62, 34), next = random(5);
  for (let i = 0; i < 46; i++) { const t = next(), x = 31 + (next() - 0.5) * 50 * (1 - t * 0.8), y = 28 - t * 20; c.ellipse(x, y, 4, 3.4, "#2b2a30"); c.ellipse(x - 1, y - 1, 2.4, 1.8, next() > 0.5 ? "#56555f" : "#41404a"); }
  c.outline(INK);
  return c;
}

export function factoryGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT), next = random(23);
  // Distance to the edge of the brick yard: above 0 is inside
  const areas = [[500, 440, 290, 74], [560, 560, 330, 160], [900, 560, 320, 150], [180, 604, 120, 44], [980, 390, 160, 60]];
  const inYard = (x: number, y: number) => Math.max(...areas.map(([ax, ay, rx, ry]) => 1 - Math.pow(Math.abs((x - ax) / rx), 3) - Math.pow(Math.abs((y - ay) / ry), 3))) + (noise(x / 22, y / 14, 41) - 0.5) * 0.35;
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const n = noise(x / 90, y / 46, 51) * 0.62 + noise(x / 26, y / 15, 52) * 0.26 + noise(x / 5, y / 3, 53) * 0.12;
    c.set(x, y, n < 0.4 ? meadow[1] : n > 0.66 ? meadow[3] : meadow[2]);
    const d = inYard(x, y);
    if (d < 0 || (d < 0.1 && hash(x >> 2, y >> 2, 7) > 0.62)) continue;
    const row = Math.floor(y / 6), at = x + (row % 2) * 6, tone = hash(Math.floor(at / 12), row, 8) * 0.6 + noise(x / 60, y / 34, 9) * 0.6;
    c.set(x, y, y % 6 === 0 || at % 12 === 0 ? yard[0] : y % 6 === 1 ? yard[4] : yard[tone > 0.8 ? 3 : tone < 0.35 ? 1 : 2]);
    if (d < 0.2 && hash(x >> 1, y >> 1, 10) > 0.9) c.set(x, y, meadow[1]);
  }
  for (let i = 0; i < 1500; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? meadow[0] : meadow[4];
    if (inYard(x, y) < -0.05) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); }
  }
  for (let i = 0; i < 46; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, petal = ["#e8784a", "#f3ecff", "#f1cf5a"][Math.floor(next() * 3)];
    for (let k = 0; k < 5; k++) { const fx = x + (next() - 0.5) * 28, fy = y + (next() - 0.5) * 15; if (inYard(fx, fy) < -0.1) flower(c, fx, fy, petal); }
  }
  // Railway: stones, wooden sleepers, two rails and a platform
  const { y: line, from } = rails;
  for (let x = from - 10; x < MAP_WIDTH; x++) for (let y = line - 14; y < line + 12; y++) if (noise(x / 4, y / 3, 61) > 0.24 || Math.abs(y - line + 1) < 9) c.set(x, y, stone[1 + Math.floor(hash(x >> 1, y >> 1, 62) * 3)]);
  for (let x = from; x < MAP_WIDTH; x += 16) c.box(x, line - 11, 8, 20, wood[2], wood[0]);
  for (const y of [line - 6, line + 2]) c.rect(from, y, MAP_WIDTH - from, 3, (_, py) => (py === y ? "#dfe3e6" : py === y + 1 ? "#8b9299" : "#4a4e55"));
  c.box(from - 8, line - 16, 9, 28, RED, INK); c.rect(from - 7, line - 8, 7, 5, "#fbf6e6"); c.rect(from - 7, line + 2, 7, 5, "#fbf6e6");
  c.box(900, line + 13, 330, 17, (x, y) => (y < line + 16 ? "#f1cf5a" : (x % 22 === 0 ? flagstone[1] : flagstone[hash(Math.floor(x / 22), 0, 5) > 0.5 ? 3 : 2])), INK);

  drawPath(c, smoothPath(factoryLayout.exitPath), 71, flagstone);
  drawPath(c, mainPath(factoryLayout), 72, flagstone);
  for (const [x, y, r] of [[300, 330, 6], [130, 736, 6], [1170, 690, 6], [820, 770, 6], [1240, 380, 6], [30, 230, 7]]) rock(c, x, y, r);
  castShadows(c, factoryLayout);
  return c;
}

export const factoryImages = (): Record<string, Canvas> => ({
  factory: grounded(factoryHall(0), 188, 9),
  "factory-half": grounded(factoryHall(1), 188, 9),
  "factory-lit-1": grounded(factoryHall(2, 0), 188, 9),
  "factory-lit-2": grounded(factoryHall(2, 0.39), 188, 9),
  "label-house": grounded(labelHouse(false), 72, 9), "label-house-open": grounded(labelHouse(true), 72, 9),
  pipes: grounded(pipes(0), 70, 6), "pipes-1": grounded(pipes(1), 70, 6), "pipes-2": grounded(pipes(2), 70, 6), "pipes-3": grounded(pipes(3), 70, 6),
  counter: grounded(counter("--"), 35, 5), "counter-1": grounded(counter("03"), 35, 5), "counter-2": grounded(counter("04"), 35, 5), "counter-3": grounded(counter("05"), 35, 5),
  stamper: grounded(stamper(0), 42, 5), "stamper-1": grounded(stamper(1), 42, 5), "stamper-2": grounded(stamper(2), 42, 5), "stamper-3": grounded(stamper(3), 42, 5),
  "boxes-messy": grounded(boxRow(false), 76, 6), "boxes-sorted": grounded(boxRow(true), 76, 6),
  belt: grounded(belt(0), 84, 6), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((step) => [`belt-${step}`, grounded(belt(step), 84, 6)])),
  cutter: grounded(cutter(0), 43, 5), "cutter-1": grounded(cutter(1), 43, 5), "cutter-2": grounded(cutter(2), 43, 5), "cutter-3": grounded(cutter(3), 43, 5),
  "washer-broken-1": grounded(washer(false, 1), 43, 5), "washer-broken-2": grounded(washer(false, 2), 43, 5),
  "washer-1": grounded(washer(true, 1), 43, 5), "washer-2": grounded(washer(true, 2), 43, 5), "washer-3": grounded(washer(true, 3), 43, 5),
  train: train(false), "train-full": train(true), "signal-red": signal(false), "signal-green": signal(true),
  "festival-lanterns": festivalLanterns(), coal: coal(),
});
