import { pond, powerLayout } from "../../src/content/power/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { brickWall, door, stoneWall } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, bush, gold, orangeRoof, plaster, slateRoof, stone, tealRoof, water, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const hill = ["#5f8a4c", "#70a056", "#82b061", "#96be6c", "#b4d283"];
const steel = ["#47525c", "#65737e", "#8796a0", "#abb8bf", "#d3dcdf"];
const copper = ["#6e3118", "#9a4a22", "#c46a34", "#e08f52", "#f6bd86"];
const RED = "#d9404c", GREEN = "#7ed957", YELLOW = window[1], DARK = ["#2b3344", "#38435a", "#4a5670"];

function bolt(c: Canvas, x: number, y: number, size: number, color: string): void {
  const s = size / 10;
  c.polygon([[x + 2 * s, y - 10 * s], [x - 5 * s, y + 1.5 * s], [x - 0.5 * s, y + 1.5 * s], [x - 3 * s, y + 10 * s], [x + 5.5 * s, y - 2.5 * s], [x + 1 * s, y - 2.5 * s], [x + 5 * s, y - 10 * s]], color);
}

function bulb(c: Canvas, x: number, y: number, color: string | null, r = 3): void {
  c.ellipse(x, y, r + 1, r + 1, INK); c.ellipse(x, y, r, r, color ?? "#55606a"); c.set(x - 1, y - 1, color ? "#fffbe0" : "#7d8f98");
}

function spark(c: Canvas, x1: number, y1: number, x2: number, y2: number, seed: number): void {
  const next = random(seed);
  let [x, y] = [x1, y1];
  for (let i = 1; i <= 5; i++) {
    const nx = x1 + ((x2 - x1) * i) / 5 + (i < 5 ? (next() - 0.5) * 9 : 0), ny = y1 + ((y2 - y1) * i) / 5 + (i < 5 ? (next() - 0.5) * 9 : 0);
    c.line(x, y, nx, ny, "#bfeaf5", 2); c.line(x, y, nx, ny, "#ffffff"); [x, y] = [nx, ny];
  }
}

/** A cloud of white steam. */
function steam(c: Canvas, points: [number, number, number][]): void {
  for (const [x, y, r] of points) c.ellipse(x, y, r + 1, r + 1, "#a9bcc4");
  for (const [x, y, r] of points) c.ellipse(x, y, r, r, "#dfe9ec");
  for (const [x, y, r] of points) c.ellipse(x - r * 0.25, y - r * 0.3, r * 0.6, r * 0.55, "#ffffff");
}

/** step 0: nobody uses it. 1 to 3: its lights blink. */
function controlBoard(step: number): Canvas {
  const c = new Canvas(138, 98), cx = 69, base = 92;
  for (const x of [cx - 46, cx + 40]) c.box(x, base - 20, 7, 20, steel[1], INK);
  c.polygon([[cx - 60, base - 18], [cx - 52, base - 34], [cx + 52, base - 34], [cx + 60, base - 18]], (_, y) => steel[y < base - 31 ? 4 : 3]);
  c.box(cx - 60, base - 19, 121, 8, steel[1], INK);
  c.box(cx - 54, base - 82, 109, 50, (x, y) => (x < cx - 50 || y < base - 78 ? tealRoof[4] : tealRoof[2]), INK);
  c.box(cx - 60, base - 88, 121, 8, wood[4], INK);
  // Two dials and a screen
  for (const [k, x] of [cx - 40, cx + 40].entries()) { c.ellipse(x, base - 64, 10, 10, INK); c.ellipse(x, base - 64, 9, 9, "#f8efd8"); const a = step ? -0.9 + step * 0.35 + k : -2.7; c.line(x, base - 64, x + Math.cos(a) * 7, base - 64 + Math.sin(a) * 7, RED, 2); c.ellipse(x, base - 64, 1.5, 1.5, INK); }
  c.box(cx - 24, base - 77, 48, 26, step ? "#1f4d42" : DARK[0], INK);
  if (step) for (let i = 0; i < 4; i++) { c.rect(cx - 20, base - 73 + i * 5, 6, 2, YELLOW); c.rect(cx - 11, base - 73 + i * 5, 14 + ((i * 7 + step * 3) % 14), 2, GREEN); }
  else c.line(cx - 18, base - 58, cx - 6, base - 72, DARK[2]);
  for (let i = 0; i < 8; i++) bulb(c, cx - 45 + i * 13, base - 43, step ? ((i + step) % 3 ? [GREEN, YELLOW, "#8fd0d6"][i % 3] : null) : i === 5 ? RED : null);
  // Buttons and levers on the desk
  for (let i = 0; i < 6; i++) c.box(cx - 44 + i * 9, base - 29, 6, 5, [RED, YELLOW, "#f8efd8"][i % 3], INK);
  for (const x of [cx + 20, cx + 32, cx + 44]) { c.line(x, base - 23, x + (step ? 3 : -3), base - 38, steel[1], 2); c.ellipse(x + (step ? 3 : -3), base - 39, 2.6, 2.6, RED); }
  c.outline(INK);
  return c;
}

function meter(good: boolean, step: number): Canvas {
  const c = new Canvas(84, 112), cx = 42, base = 106, y = base - 62;
  c.box(cx - 22, base - 26, 45, 26, (px, py) => brickWall(px, py), INK); c.box(cx - 25, base - 30, 51, 6, stone[4], INK);
  c.box(cx - 5, base - 40, 11, 12, steel[2], INK);
  c.ellipse(cx, y, 30, 30, INK); c.ellipse(cx, y, 29, 29, (px, py) => copper[px + py < cx + y - 14 ? 4 : px + py < cx + y + 12 ? 2 : 1]); c.ellipse(cx, y, 24, 24, INK); c.ellipse(cx, y, 23, 23, "#fbf3df");
  // The coloured part goes from green, at the left, to red
  for (let a = 0; a <= 100; a++) { const t = Math.PI * (1 + a / 100); for (let r = 16; r < 21; r++) c.set(cx + Math.cos(t) * r, y + 4 + Math.sin(t) * r, a < 50 ? "#6fae4e" : a < 75 ? YELLOW : RED); }
  const t = Math.PI * (good ? 1.24 + step * 0.03 : 1.86 + [0, 0.05, -0.04, 0.08][step]);
  c.line(cx, y + 4, cx + Math.cos(t) * 18, y + 4 + Math.sin(t) * 18, INK, 3); c.ellipse(cx, y + 4, 3.4, 3.4, copper[1]);
  bolt(c, cx, y + 15, 6, good ? "#6fae4e" : RED);
  c.box(cx - 4, y - 36, 9, 7, steel[1], INK); bulb(c, cx, y - 38, good ? GREEN : step % 2 ? "#ff7a6b" : RED, 4);
  if (!good && step % 2) for (const [dx, dy] of [[-12, -4], [12, -4], [-8, -10], [8, -10]]) c.line(cx + dx * 0.7, y - 38 + dy * 0.7, cx + dx, y - 38 + dy, RED, 2);
  c.outline(INK);
  return c;
}

/** swing: -1, 0 or 1 while it rings, or null when it is quiet. */
function bellFrame(swing: number | null): Canvas {
  const c = new Canvas(112, 112), cx = 56, base = 106, top = base - 88;
  for (const s of [-1, 1]) { c.line(cx + s * 34, base - 2, cx + s * 26, top + 6, wood[3], 7); c.line(cx + s * 32, base - 2, cx + s * 24, top + 6, wood[4], 2); c.box(cx + s * 34 - 8, base - 6, 17, 6, stone[3], INK); }
  c.line(cx - 29, base - 30, cx + 29, base - 30, wood[2], 4);
  c.box(cx - 34, top, 69, 8, (_, y) => wood[y < top + 3 ? 5 : 3], INK);
  c.polygon([[cx - 40, top], [cx, top - 15], [cx + 41, top]], (x, y) => orangeRoof[(top - y) % 6 === 0 ? 0 : x < cx ? 3 : 2]);
  const lean = (swing ?? 0) * 0.42, spin = (x: number, y: number): [number, number] => [cx + x * Math.cos(lean) - y * Math.sin(lean), top + 9 + x * Math.sin(lean) + y * Math.cos(lean)];
  const shape: [number, number][] = [[-4, 0], [4, 0], [10, 6], [12, 20], [18, 30], [18, 34], [-18, 34], [-18, 30], [-12, 20], [-10, 6]];
  const [tx, ty] = spin(-(swing ?? 0) * 9, 38); c.ellipse(tx, ty, 4.5, 4.5, INK); c.ellipse(tx, ty, 3.5, 3.5, steel[2]);
  c.polygon(shape.map(([x, y]) => spin(x * 1.1, y * 1.03 - 0.6)), INK);
  c.polygon(shape.map(([x, y]) => spin(x, y)), (x, y) => { const u = (x - cx) * Math.cos(lean) + (y - top) * Math.sin(lean); return gold[u < -7 ? 5 : u < 1 ? 4 : u < 8 ? 3 : 2]; });
  const [ax, ay] = spin(-16, 27), [bx, by] = spin(16, 27); c.line(ax, ay, bx, by, gold[1], 2);
  if (swing) for (const [r, n] of [[27, 0], [35, 1]] as const) for (let k = -6; k <= 6; k++) {
    if (n && Math.abs(swing) < 1) continue;
    const a = (swing > 0 ? Math.PI : 0) + k * 0.09; c.rect(cx + Math.cos(a) * r - 1, top + 30 + Math.sin(a) * r, 2, 2, "#fffbe0");
  }
  if (swing === null) { c.ellipse(cx + 20, top - 12, 5, 3.6, "#3b7f84"); c.ellipse(cx + 25, top - 15, 3, 3, "#3b7f84"); c.rect(cx + 28, top - 15, 2, 1, YELLOW); c.set(cx + 26, top - 16, INK); c.rect(cx + 13, top - 13, 4, 2, "#24565e"); } // a bird
  c.outline(INK);
  return c;
}

/** turn: how far the sails have moved, from 0 to 1 for a quarter of a circle. */
function windmill(turn: number, awake: boolean): Canvas {
  const c = new Canvas(172, 192), cx = 86, base = 186, hub = base - 104;
  // Tower, wider at the bottom
  const half = (y: number) => 19 + ((y - (base - 112)) / 112) * 15;
  for (let y = base - 112; y < base; y++) for (let x = Math.round(cx - half(y)); x <= cx + half(y); x++) {
    const u = (x - cx) / half(y);
    c.set(x, y, y > base - 12 ? stoneWall(x, y, u > 0.6) : (hash(x >> 2, y >> 2, 5) > 0.94 ? plaster[0] : plaster[u < -0.3 ? 3 : u < 0.45 ? 2 : 1]));
  }
  for (const y of [base - 76, base - 42]) c.rect(cx - half(y), y, half(y) * 2 + 1, 4, (_, py) => wood[py === y ? 4 : 2]);
  c.polygon([[cx - 25, base - 110], [cx - 14, base - 130], [cx, base - 137], [cx + 14, base - 130], [cx + 26, base - 110]], (x, y) => orangeRoof[(base - y) % 7 === 0 ? 0 : x < cx - 6 ? 4 : x < cx + 8 ? 3 : 1]);
  c.box(cx - 27, base - 112, 55, 5, wood[3], INK);
  door(c, cx, base, 16, 25);
  for (const [x, y] of [[cx - 5, base - 64], [cx + 13, base - 34]]) { c.box(x - 1, y - 1, 11, 13, wood[2], INK); c.rect(x + 1, y + 1, 7, 9, (px) => (awake ? window[px < x + 4 ? 2 : 1] : DARK[1])); c.rect(x + 4, y + 1, 1, 9, wood[1]); }
  // Four sails
  for (let k = 0; k < 4; k++) {
    const a = (k + turn) * (Math.PI / 2) + 0.35, along = [Math.cos(a), Math.sin(a)], side = [-Math.sin(a), Math.cos(a)];
    const at = (l: number, w: number): [number, number] => [cx + along[0] * l + side[0] * w, hub + along[1] * l + side[1] * w];
    c.polygon([at(17, -1), at(75, -1), at(75, 17), at(17, 13)], INK);
    c.polygon([at(18, 0), at(74, 0), at(74, 16), at(18, 12)], (x, y) => { const l = (x - cx) * along[0] + (y - hub) * along[1]; return Math.floor(l) % 10 === 0 ? "#c9b48a" : l > 60 ? RED : "#fbf3df"; });
    c.line(...at(18, 7), ...at(74, 8), "#c9b48a");
    c.line(...at(0, 0), ...at(76, 0), INK, 4); c.line(...at(0, 0), ...at(75, 0), wood[3], 2);
  }
  c.ellipse(cx, hub, 7, 7, INK); c.ellipse(cx, hub, 6, 6, wood[3]); c.ellipse(cx - 1, hub - 1, 3, 3, YELLOW);
  c.outline(INK);
  return c;
}

function boiler(loud: boolean, step: number): Canvas {
  const c = new Canvas(168, 164), cx = 84, base = 158;
  c.box(cx - 48, base - 12, 97, 12, (x, y) => stoneWall(x, y), INK);
  // Pipe and chimney on the right
  c.box(cx + 24, base - 124, 15, 60, (x) => steel[x < cx + 28 ? 4 : x < cx + 34 ? 2 : 1], INK); c.box(cx + 20, base - 128, 23, 7, steel[3], INK);
  c.box(cx + 38, base - 40, 26, 9, copper[2], INK); c.box(cx + 56, base - 40, 9, 40, (x) => copper[x < cx + 59 ? 3 : 1], INK);
  // The copper boiler
  const round = (x: number) => copper[x < cx - 28 ? 2 : x < cx - 14 ? 4 : x < cx + 8 ? 3 : x < cx + 24 ? 2 : 1];
  c.ellipse(cx, base - 84, 42, 18, INK); c.ellipse(cx, base - 84, 41, 17, (x) => round(x));
  c.box(cx - 42, base - 84, 85, 74, (x) => round(x), INK); c.rect(cx - 41, base - 85, 83, 4, (x) => round(x));
  for (const y of [base - 72, base - 26]) { c.rect(cx - 43, y, 87, 6, (x, py) => (py === y ? YELLOW : x > cx + 20 ? gold[1] : gold[3])); for (let x = cx - 38; x < cx + 42; x += 10) c.rect(x, y + 2, 2, 2, gold[0]); }
  // Fire door
  c.box(cx - 17, base - 58, 34, 26, steel[1], INK); c.box(cx - 13, base - 54, 26, 18, "#4a1f14", INK);
  for (let i = 0; i < 5; i++) { const h = (loud ? 13 : 8) - Math.abs(i - 2) * 2 + ((i + step) % 2) * 3; c.polygon([[cx - 11 + i * 5, base - 38], [cx - 9 + i * 5, base - 38 - h], [cx - 6 + i * 5, base - 38]], i % 2 ? YELLOW : "#e2694a"); }
  c.rect(cx - 13, base - 46, 26, 1, INK);
  // Pressure dial
  c.ellipse(cx + 27, base - 52, 7, 7, INK); c.ellipse(cx + 27, base - 52, 6, 6, "#fbf3df"); const a = loud ? -0.4 + step * 0.2 : -2.4; c.line(cx + 27, base - 52, cx + 27 + Math.cos(a) * 5, base - 52 + Math.sin(a) * 5, RED);
  // The whistle
  c.box(cx - 24, base - 114, 7, 20, gold[2], INK); c.box(cx - 28, base - 126, 15, 14, (x) => gold[x < cx - 23 ? 5 : x < cx - 18 ? 3 : 2], INK); c.box(cx - 26, base - 121, 11, 4, INK, INK); c.ellipse(cx - 20.5, base - 128, 3, 3, RED);
  if (loud) {
    const g = step * 2;
    steam(c, [[cx - 38, base - 120, 5 + step], [cx - 48 - g, base - 124, 8], [cx - 60 - g, base - 122 - step, 10], [cx - 58, base - 136 - g, 9], [cx - 44, base - 136 - step, 8]]);
    steam(c, [[cx - 6, base - 122, 4 + step], [cx + 3 + g, base - 130, 7], [cx + 8 + step, base - 142, 8]]);
    for (const [x, y, dx, dy] of [[-20, -140, 0, -8], [-32, -146, -4, -7], [-8, -148, 4, -7]]) if ((step + dx) % 3) c.line(cx + x, base + y, cx + x + dx, base + y + dy, "#fffbe0", 2);
  } else { c.box(cx + 44, base - 58, 12, 10, "#f8efd8", INK); c.rect(cx + 55, base - 55, 4, 4, INK); c.set(cx + 48 + step, base - 62, "#dfe9ec"); c.set(cx + 49 - step, base - 65, "#dfe9ec"); } // somebody's tea
  c.outline(INK);
  return c;
}

function wheel(c: Canvas, x: number, y: number, r: number, turn: number, wild: boolean): void {
  const ramp = wild ? ["#7a1f1c", "#b8352c", "#ee6a4a", "#ffb27a"] : [steel[0], steel[1], steel[2], steel[4]];
  for (let k = 0; k < 16; k++) { const a = ((k + turn) / 16) * Math.PI * 2; c.rect(x + Math.cos(a) * (r + 1) - 2, y + Math.sin(a) * (r + 1) - 2, 5, 5, INK); c.rect(x + Math.cos(a) * (r + 1) - 1, y + Math.sin(a) * (r + 1) - 1, 3, 3, ramp[2]); }
  c.ellipse(x, y, r + 1, r + 1, INK); c.ellipse(x, y, r, r, (px, py) => ramp[px + py < x + y - r * 0.5 ? 3 : px + py < x + y + r * 0.6 ? 2 : 1]);
  c.ellipse(x, y, r - 6, r - 6, INK); c.ellipse(x, y, r - 7, r - 7, wild ? "#4a1f14" : DARK[0]);
  for (let k = 0; k < 6; k++) { const a = ((k + turn * 0.4) / 6) * Math.PI * 2; c.line(x, y, x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6), ramp[2], wild ? 2 : 3); }
  c.ellipse(x, y, 5, 5, INK); c.ellipse(x, y, 4, 4, ramp[3]);
}

/** lights: which windows are on. The right wheel is wild until the end. */
function powerHall(lights: "few" | "other" | "all", step: number): Canvas {
  const c = new Canvas(364, 268), cx = 182, base = 262, all = lights === "all";
  const lit = (i: number) => all || (lights === "few" ? i % 3 === 0 : i % 3 === 1);
  // Chimney behind the right wing
  c.box(cx + 118, base - 218, 22, 130, (x, y) => (Math.floor((base - y) / 22) % 5 === 4 ? "#f8efd8" : brickWall(x, y, x > cx + 132)), INK); c.box(cx + 114, base - 222, 30, 7, stone[4], INK);
  // Two coils on the roof
  for (const s of [-1, 1]) {
    const x = cx + s * 76;
    c.box(x - 10, base - 126, 21, 10, steel[1], INK); for (let k = 0; k < 6; k++) c.box(x - 7 + (k > 2 ? 1 : 0), base - 131 - k * 5, 15 - (k > 2 ? 2 : 0), 5, copper[k % 2 ? 2 : 3], INK);
    c.ellipse(x, base - 166, 9, 9, INK); c.ellipse(x, base - 166, 8, 8, (px, py) => steel[px + py < x + base - 170 ? 4 : px + py < x + base - 162 ? 3 : 2]);
  }
  // Wings
  for (const s of [-1, 1]) {
    const x = s < 0 ? cx - 156 : cx + 44;
    c.box(x, base - 96, 113, 96, (px, py) => (py > base - 10 ? stoneWall(px, py) : brickWall(px, py, py < base - 86)), INK);
    c.polygon([[x - 6, base - 95], [x + 8, base - 119], [x + 105, base - 119], [x + 119, base - 95]], (px, py) => slateRoof[(base - py) % 8 === 0 ? 1 : (px + py) % 14 === 0 ? 2 : py < base - 114 ? 4 : 3]);
    c.box(x - 6, base - 97, 126, 5, steel[3], INK);
  }
  // Tall windows and the two wheels
  const pane = (x: number, y: number, w: number, h: number, on: boolean) => { c.ellipse(x + w / 2 - 0.5, y, w / 2 + 2, w / 2 + 1, stone[4]); c.box(x - 2, y, w + 4, h + 2, stone[4], INK); c.ellipse(x + w / 2 - 0.5, y, w / 2, w / 2, on ? window[3] : DARK[2]); c.rect(x, y, w, h, (px, py) => (on ? window[py < y + h * 0.4 ? 3 : px < x + w / 2 ? 2 : 1] : DARK[py < y + 6 ? 2 : 1])); c.rect(x + w / 2, y - w / 2, 1, h + w / 2, INK); c.rect(x, y + h / 2, w, 1, INK); };
  [[-146, 0], [-62, 1], [50, 2], [134, 3]].forEach(([x, i]) => pane(cx + x, base - 66, 13, 38, lit(i)));
  wheel(c, cx - 97, base - 42, 26, step / 3, false);
  wheel(c, cx + 97, base - 42, 26, all ? 0 : step * 0.45, !all);
  if (!all) for (let k = 0; k < 3; k++) { const a = k * 2.1 + step * 1.3; c.line(cx + 97 + Math.cos(a) * 32, base - 42 + Math.sin(a) * 32, cx + 97 + Math.cos(a) * 39, base - 42 + Math.sin(a) * 39, "#ffd9a0", 2); }
  // The middle building with the lightning sign
  c.box(cx - 48, base - 148, 97, 148, (px, py) => (py > base - 10 ? stoneWall(px, py) : px < cx - 41 || px > cx + 41 ? stoneWall(px, py) : brickWall(px, py)), INK);
  c.polygon([[cx - 57, base - 146], [cx, base - 184], [cx + 58, base - 146]], (px, py) => tealRoof[(base - py) % 8 === 0 ? 0 : px < cx ? 3 : 2]); c.box(cx - 58, base - 149, 117, 6, tealRoof[4], INK);
  c.ellipse(cx, base - 118, 23, 23, INK); c.ellipse(cx, base - 118, 22, 22, stone[4]); c.ellipse(cx, base - 118, 18, 18, INK); c.ellipse(cx, base - 118, 17, 17, all ? "#2f6d74" : DARK[0]); bolt(c, cx, base - 118, 13, all ? window[2] : lights === "few" ? "#8a7434" : window[1]);
  for (const [i, x] of [-34, 23].entries()) pane(cx + x, base - 78, 12, 20, lit(i + 1));
  // Big double door
  c.box(cx - 22, base - 50, 45, 50, stone[4], INK); c.box(cx - 18, base - 46, 37, 46, (x, y) => (all ? window[y > base - 8 ? 0 : Math.abs(x - cx) < 9 ? 3 : 1] : (x - cx + 18) % 6 === 0 ? tealRoof[0] : tealRoof[2]), INK);
  if (all) { for (const x of [cx - 17, cx + 12]) c.box(x, base - 45, 7, 45, tealRoof[2], INK); c.box(cx - 6, base - 18, 13, 18, steel[2], INK); bulb(c, cx, base - 21, GREEN, 2); }
  else { c.rect(cx, base - 45, 1, 45, INK); for (const x of [cx - 4, cx + 3]) c.ellipse(x, base - 22, 1.6, 1.6, YELLOW); }
  c.box(cx - 24, base - 56, 49, 7, wood[4], INK);
  if (all) spark(c, cx - 68, base - 168, cx - 14, base - 176, step + 3); if (all) spark(c, cx + 68, base - 168, cx + 14, base - 176, step + 9);
  if (!all && lights === "other") spark(c, cx + 84, base - 168, cx + 108, base - 150, step + 5);
  c.outline(INK);
  return c;
}

/** One post in the middle, with half of the wire to the next post at each side. */
function powerLine(lit: boolean): Canvas {
  const c = new Canvas(161, 112), cx = 80, base = 108;
  const wire = (x: number, top: number) => top + 22 * (1 - (1 - Math.abs(x - cx) / 80) ** 2);
  c.box(cx - 3, base - 98, 7, 98, (x) => wood[x < cx ? 4 : 2], INK);
  for (const [y, half] of [[base - 92, 17], [base - 80, 13]]) { c.box(cx - half, y, half * 2 + 1, 5, wood[3], INK); for (const s of [-1, 1]) c.box(cx + s * (half - 3) - 2, y - 5, 5, 6, "#8fd0d6", INK); }
  for (const top of [base - 96, base - 84]) for (let x = 0; x < 161; x++) if (Math.abs(x - cx) > 9) c.set(x, wire(x, top), "#3d4650");
  for (const x of [cx - 60, cx - 40, cx - 20, cx + 20, cx + 40, cx + 60]) { const y = wire(x, base - 84); c.rect(x, y, 1, 3, INK); bulb(c, x, y + 6, lit ? [window[2], "#ffb27a", "#bfeaf5"][Math.abs(x) % 3] : null, 2.4); }
  return c;
}

function transformer(): Canvas {
  const c = new Canvas(62, 66), cx = 31, base = 60;
  c.box(cx - 22, base - 34, 45, 34, (x) => steel[(x - cx + 22) % 6 < 2 ? 1 : 3], INK); c.box(cx - 25, base - 39, 51, 7, steel[4], INK); c.box(cx - 25, base - 4, 51, 5, stone[2], INK);
  for (const x of [-13, 0, 13]) { c.box(cx + x - 3, base - 51, 7, 13, "#f8efd8", INK); c.rect(cx + x - 2, base - 47, 5, 1, copper[1]); c.rect(cx + x - 2, base - 43, 5, 1, copper[1]); }
  c.polygon([[cx, base - 31], [cx - 13, base - 9], [cx + 14, base - 9]], INK); c.polygon([[cx, base - 28], [cx - 10, base - 11], [cx + 11, base - 11]], window[1]); bolt(c, cx, base - 17, 5.5, INK);
  c.outline(INK);
  return c;
}

/** A tall signal lamp. step 0: dark. 1 and 2: it shines green. */
function signalLamp(step: number): Canvas {
  const c = new Canvas(80, 118), cx = 40, base = 112;
  c.box(cx - 13, base - 10, 27, 10, (x, y) => stoneWall(x, y), INK); c.box(cx - 4, base - 62, 9, 53, (x) => steel[x < cx - 1 ? 4 : x < cx + 2 ? 2 : 1], INK);
  for (let y = base - 52; y < base - 14; y += 9) { c.rect(cx + 5, y, 5, 2, steel[1]); c.rect(cx - 9, y, 5, 2, steel[1]); }
  c.ellipse(cx, base - 80, 20, 20, INK); c.ellipse(cx, base - 80, 19, 19, (x) => copper[x < cx - 6 ? 3 : x < cx + 8 ? 2 : 1]); c.ellipse(cx, base - 80, 15, 15, INK);
  c.ellipse(cx, base - 80, 14, 14, (x, y) => (step ? (x + y < cx + base - 88 ? "#d9ffc4" : "#7ed957") : DARK[x + y < cx + base - 88 ? 2 : 1]));
  if (step === 2) c.ellipse(cx, base - 80, 8, 8, "#eaffdc");
  c.polygon([[cx - 19, base - 96], [cx, base - 108], [cx + 20, base - 96]], (x) => orangeRoof[x < cx ? 3 : 2]); c.rect(cx - 21, base - 97, 43, 3, INK);
  c.outline(INK);
  return c;
}

/** The cupboard with the settings. Open, it shows switches that stay as they are. */
function settingsBox(open: boolean, step: number): Canvas {
  const c = new Canvas(82, 84), cx = 41, base = 78;
  for (const x of [cx - 18, cx + 12]) c.box(x, base - 8, 7, 8, steel[1], INK);
  c.box(cx - 24, base - 66, 49, 60, (x, y) => (x < cx - 20 || y < base - 63 ? tealRoof[4] : tealRoof[3]), INK);
  if (open) {
    c.box(cx - 19, base - 60, 39, 48, DARK[0], INK);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const x = cx - 13 + i * 12, y = base - 53 + j * 14; bulb(c, x + 1, y, [GREEN, YELLOW, "#8fd0d6"][(i + j + step) % 3], 2); c.rect(x - 1, y + 5, 5, 6, steel[3]); c.rect(x, y + 5, 3, 3, RED); }
    c.polygon([[cx + 24, base - 66], [cx + 37, base - 61], [cx + 37, base - 4], [cx + 24, base - 7]], INK); c.polygon([[cx + 25, base - 65], [cx + 36, base - 60], [cx + 36, base - 5], [cx + 25, base - 8]], tealRoof[2]);
    c.rect(cx + 28, base - 48, 6, 14, "#fbf3df"); for (let i = 0; i < 3; i++) c.rect(cx + 29, base - 45 + i * 4, 4, 1, "#8a7a68");
  } else {
    c.box(cx - 19, base - 60, 39, 48, tealRoof[2], INK); c.ellipse(cx + 13, base - 36, 3, 3, INK); c.ellipse(cx + 13, base - 36, 2, 2, YELLOW);
    c.box(cx - 13, base - 54, 21, 12, "#fbf3df", INK); for (const y of [base - 50, base - 47]) c.rect(cx - 10, y, 15, 1, "#8a7a68");
    for (let i = 0; i < 4; i++) c.rect(cx - 12, base - 26 + i * 3, 18, 1, tealRoof[0]);
  }
  c.outline(INK);
  return c;
}

function hay(): Canvas {
  const c = new Canvas(44, 38);
  c.ellipse(22, 20, 18, 14, (x, y) => gold[Math.max(1, Math.min(5, Math.floor((38 - x - y) / 9 + 3 + (hash(x, y >> 1, 3) - 0.5) * 1.6)))]);
  for (let r = 3; r < 14; r += 4) for (let a = 0; a < 40; a++) c.set(22 + Math.cos(a / 6.3) * r * 1.2, 20 + Math.sin(a / 6.3) * r * 0.95, gold[1]);
  c.outline(INK);
  return c;
}

export function powerGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT), next = random(47);
  const yards = [[980, 412, 236, 50], [566, 402, 110, 34], [150, 462, 86, 28], [340, 574, 62, 24], [540, 624, 66, 24]];
  const yard = (x: number, y: number) => Math.max(...yards.map(([px, py, rx, ry]) => 1 - Math.pow(Math.abs((x - px) / rx), 3) - Math.pow(Math.abs((y - py) / ry), 3))) + (noise(x / 13, y / 8, 91) - 0.5) * 0.3;
  const fields = [[966, 690, 250, 92, 1], [596, 214, 210, 40, 2], [170, 316, 130, 34, 3]];
  const wheat = (x: number, y: number) => Math.max(...fields.map(([px, py, rx, ry]) => 1 - Math.pow(Math.abs((x - px) / rx), 4) - Math.pow(Math.abs((y - py) / ry), 4))) + (noise(x / 16, y / 10, 92) - 0.5) * 0.2;
  const bank = (x: number, y: number) => 1 - Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) + (noise(x / 18, y / 10, 93) - 0.5) * 0.16;
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    // Long, soft hills
    const ridge = Math.sin(y / 46 + Math.sin(x / 170) * 1.5 + noise(x / 120, y / 60, 94) * 1.4), n = noise(x / 26, y / 15, 95) * 0.5 + noise(x / 5, y / 3, 96) * 0.22 + ridge * 0.2 + 0.18;
    c.set(x, y, hill[n < 0.36 ? 1 : n > 0.68 ? 3 : 2]);
    const w = wheat(x, y), g = yard(x, y), p = bank(x, y);
    if (w > 0 && g < 0) {
      const row = (y + Math.round(Math.sin(x / 60) * 3) + 900) % 7;
      c.set(x, y, w < 0.06 ? gold[1] : row === 0 ? gold[1] : hash(x >> 1, y, 97) > 0.8 ? gold[5] : gold[row < 3 ? 4 : 3]);
    }
    if (g > 0) c.set(x, y, stone[g < 0.07 ? 1 : hash(x >> 1, y >> 1, 98) > 0.86 ? (hash(x >> 1, y >> 1, 99) > 0.5 ? 4 : 1) : noise(x / 30, y / 16, 90) > 0.5 ? 3 : 2]);
    if (p > 0) c.set(x, y, p < 0.05 ? "#5f5a34" : p < 0.1 ? "#8b7a55" : p < 0.14 ? water[5] : p < 0.24 ? water[4] : water[noise(x / 26, y / 7, 89) > 0.5 ? 3 : 2]);
  }
  const free = (x: number, y: number) => yard(x, y) < -0.05 && wheat(x, y) < -0.03 && bank(x, y) < -0.05;
  for (let i = 0; i < 1500; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? hill[0] : hill[4];
    if (free(x, y)) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); c.line(x + 4, y, x + 5, y - 2, color); }
  }
  for (let i = 0; i < 60; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, petal = ["#fbf6e6", "#e2584a", "#7fa8e8"][Math.floor(next() * 3)];
    for (let k = 0; k < 5; k++) { const fx = x + (next() - 0.5) * 28, fy = y + (next() - 0.5) * 15; if (free(fx, fy)) flower(c, fx, fy, petal); }
  }
  // Reeds and stones around the pond
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2 + next() * 0.2, x = pond.x + Math.cos(a) * (pond.rx - 3), y = pond.y + Math.sin(a) * (pond.ry - 2);
    if (k % 3 === 0) rock(c, x, y, 3 + Math.floor(next() * 5));
    else if (k % 3 === 1) for (let i = 0; i < 5; i++) { c.line(x + i * 3, y + 3, x + i * 3 + (next() - 0.5) * 5, y - 9 - next() * 6, bush[1 + (i % 3)]); if (i % 2) c.rect(x + i * 3, y - 11, 2, 4, wood[1]); }
    else foliage(c, [{ x, y, r: 6 + next() * 4 }], bush, k + 7, 0.12);
  }
  for (const [x, y] of [[130, 708], [210, 726], [236, 704]]) { c.ellipse(x, y, 8, 3.6, "#33603c"); c.ellipse(x, y - 1, 7, 3, "#6f9a55"); flower(c, x - 2, y - 3, "#fadcea"); }
  for (const [x, y, r] of [[300, 470, 6], [720, 640, 6], [900, 520, 6], [1210, 500, 5], [390, 520, 5], [500, 300, 6], [860, 300, 6]]) rock(c, x, y, r);
  drawPath(c, smoothPath(powerLayout.exitPath), 85);
  drawPath(c, mainPath(powerLayout), 86);
  castShadows(c, powerLayout);
  return c;
}

export const powerImages = (): Record<string, Canvas> => ({
  "control-board": grounded(controlBoard(0), 60, 6), ...Object.fromEntries([1, 2, 3].map((n) => [`control-board-${n}`, grounded(controlBoard(n), 60, 6)])),
  ...Object.fromEntries([1, 2, 3].map((n) => [`meter-high-${n}`, grounded(meter(false, n), 30, 5)])), ...Object.fromEntries([1, 2].map((n) => [`meter-good-${n}`, grounded(meter(true, n), 30, 5)])),
  "bell-ringing-1": grounded(bellFrame(-1), 40, 5), "bell-ringing-2": grounded(bellFrame(0), 40, 5), "bell-ringing-3": grounded(bellFrame(1), 40, 5), "bell-quiet": grounded(bellFrame(null), 40, 5),
  windmill: grounded(windmill(0, false), 42, 7), ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((n) => [`windmill-${n + 1}`, grounded(windmill(n / 6, true), 42, 7)])),
  ...Object.fromEntries([1, 2, 3].map((n) => [`boiler-loud-${n}`, grounded(boiler(true, n), 56, 6)])), "boiler-calm-1": grounded(boiler(false, 0), 56, 6), "boiler-calm-2": grounded(boiler(false, 1), 56, 6),
  "power-hall-1": grounded(powerHall("few", 1), 160, 9), "power-hall-2": grounded(powerHall("other", 2), 160, 9), ...Object.fromEntries([0, 1, 2].map((n) => [`power-hall-lit-${n + 1}`, grounded(powerHall("all", n), 160, 9)])),
  "signal-lamp": grounded(signalLamp(0), 18, 4), "signal-lamp-1": grounded(signalLamp(1), 18, 4), "signal-lamp-2": grounded(signalLamp(2), 18, 4),
  "settings-box": grounded(settingsBox(false, 0), 28, 5), "settings-box-open-1": grounded(settingsBox(true, 0), 28, 5), "settings-box-open-2": grounded(settingsBox(true, 1), 28, 5),
  "power-line": powerLine(false), "power-line-lit": powerLine(true), transformer: transformer(), hay: hay(),
});
