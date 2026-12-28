import { workshopLayout, streamX } from "../../src/content/workshop/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { type Point, smoothPath } from "../../src/map/path.ts";
import { HALF_PATH, castShadows, measure } from "./background.ts";
import { type House, door, glowingWindow, house } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, brownRoof, bush, ember, gold, orangeRoof, plaster, slateRoof, stone, tealRoof, water, window, wood } from "./palette.ts";

const autumn = ["#7c7a34", "#8e8a3c", "#a19a45", "#b3a94f", "#c9bd66"];
const dust = ["#a87d4b", "#bd935d", "#cfa871", "#ddbb88", "#ead0a2"];

/** Puts a soft shadow behind an object that comes and goes, because the ground cannot hold it. */
export function grounded(image: Canvas, rx: number, ry: number): Canvas {
  const c = new Canvas(Math.max(image.width, Math.ceil(rx * 2.4)), image.height);
  c.ellipse(c.width / 2 + rx * 0.12, c.height - ry - 1, rx, ry, "#33421c", 0.3);
  c.draw(image, Math.round((c.width - image.width) / 2), 0);
  return c;
}

const centre = (c: Canvas) => ({ cx: Math.floor(c.width / 2), base: c.height - 6 });

function saw(c: Canvas, x: number, y: number, r: number, turn: number): void {
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 + turn; c.rect(x + Math.cos(a) * (r + 0.6) - 0.5, y + Math.sin(a) * (r + 0.6) - 0.5, 2, 2, stone[3]); }
  c.ellipse(x, y, r, r, stone[3]); c.ellipse(x - 1, y - 1, r * 0.68, r * 0.68, stone[4]);
  c.line(x, y, x + Math.cos(turn * 3) * r * 0.7, y + Math.sin(turn * 3) * r * 0.7, stone[2]);
  c.ellipse(x, y, 2, 2, stone[1]);
}

function workHall(lit: boolean, turn = 0): Canvas {
  const c = house({ half: 108, depth: 72, rise: 46, wall: 76, roof: brownRoof, walls: "planks", chimney: 58 });
  const { cx, base } = centre(c);
  const left = cx - 60, top = base - 60, w = 120;
  c.box(left - 5, top - 6, w + 10, 7, wood[4], INK);
  c.box(left - 5, top, 6, 60, wood[4], INK); c.box(left + w - 1, top, 6, 60, wood[2], INK);
  c.rect(left, top, w, 60, (x, y) => {
    const back = y < base - 16;
    if (lit) return back ? (x % 9 === 0 ? "#7d4f26" : Math.hypot(x - cx, y - top - 14) < 38 ? "#b87a3c" : "#96612f") : (hash(x >> 1, y, 2) > 0.7 ? dust[3] : dust[2]);
    return back ? (x % 9 === 0 ? "#2c2019" : "#3a2b21") : "#4a382a";
  });
  // Lantern, saw bench and planks
  c.rect(cx - 0.5, top, 1, 8, INK); c.box(cx - 4, top + 7, 9, 9, lit ? window[3] : "#5f707b", INK);
  if (lit) saw(c, cx - 4, base - 25, 9, turn); else saw(c, cx - 4, base - 25, 9, 0.2);
  c.box(cx - 32, base - 24, 62, 7, lit ? wood[5] : wood[3], INK);
  for (const x of [cx - 28, cx + 21]) c.box(x, base - 18, 5, 16, lit ? wood[3] : wood[1], INK);
  c.box(cx + 4, base - 28, 34, 5, lit ? wood[4] : wood[2], INK);
  for (let i = 0; i < 4; i++) c.box(left + 4 + i * 5, base - 44 + (i % 2) * 5, 5, 42 - (i % 2) * 5, wood[(lit ? 3 : 1) + (i % 2)], INK);
  if (lit) { c.ellipse(cx - 6, base - 3, 20, 4, dust[4]); c.ellipse(cx - 6, base - 5, 12, 3, "#f5e2bb"); }
  for (const x of [cx - 90, cx + 77]) glowingWindow(c, x, base - 44, 13, 15, false, lit);
  // Sign with a saw
  c.box(cx - 17, base - 84, 34, 14, wood[4], INK);
  c.polygon([[cx - 11, base - 80], [cx + 7, base - 80], [cx + 7, base - 77], [cx - 11, base - 74]], stone[4]);
  c.box(cx + 6, base - 81, 6, 7, orangeRoof[2], INK);
  c.outline(INK);
  return c;
}

const hammer = (c: Canvas, x: number, y: number) => { c.rect(x + 2, y, 2, 13, wood[4]); c.box(x - 1, y - 1, 8, 5, stone[3], INK); };
const handSaw = (c: Canvas, x: number, y: number) => { c.polygon([[x, y], [x + 15, y + 1], [x + 15, y + 3], [x, y + 7]], stone[4]); c.line(x, y + 7, x + 15, y + 3, stone[1]); c.box(x - 5, y, 6, 8, orangeRoof[2], INK); };

function shed(tools: boolean): Canvas {
  const c = house({ half: 64, depth: 46, rise: 34, wall: 46, roof: slateRoof, walls: "planks" });
  const { cx, base } = centre(c);
  door(c, cx, base, 20, 32);
  for (const x of [cx - 50, cx + 18]) c.box(x, base - 35, 32, 26, wood[tools ? 5 : 2], INK);
  if (tools) {
    handSaw(c, cx - 40, base - 32); hammer(c, cx - 45, base - 23); hammer(c, cx - 34, base - 23);
    c.rect(cx - 26, base - 23, 2, 12, stone[2]); c.box(cx - 28, base - 25, 6, 4, "#c8432e", INK);
    hammer(c, cx + 23, base - 31); c.box(cx + 33, base - 31, 4, 17, stone[3], INK); c.rect(cx + 41, base - 31, 3, 9, "#3b7f84"); c.rect(cx + 42, base - 22, 1, 8, stone[1]);
  } else for (const x of [cx - 43, cx - 33, cx + 25, cx + 35]) { c.rect(x, base - 31, 3, 13, wood[1]); c.rect(x - 1, base - 31, 5, 3, wood[1]); }
  c.outline(INK);
  return c;
}

function paintRoom(color: boolean): Canvas {
  const shape: House = { half: 54, depth: 42, rise: 32, wall: 42, roof: color ? tealRoof : slateRoof, walls: "plaster" };
  const c = house(shape);
  const { cx, base } = centre(c);
  if (color) {
    const bands = ["#d9573d", "#e8a33a", "#f1cf5a", "#7fa64a", "#3b7f84"];
    for (let i = 0; i < 5; i++) c.rect(cx - 37 + i * 15, base - 36, 15, 5, bands[i]);
  } else for (let i = 0; i < 60; i++) c.set(cx - 38 + hash(i, 1) * 76, base - 36 + hash(i, 2) * 30, "#8f8874");
  glowingWindow(c, cx - 36, base - 26, 13, 12, false, color);
  glowingWindow(c, cx + 23, base - 26, 13, 12, false, color);
  door(c, cx, base, 16, 26);
  const buckets = color ? ["#d9573d", "#f1cf5a", "#3b7f84"] : [stone[1], stone[1], stone[1]];
  buckets.forEach((paint, i) => { const x = cx + 13 + i * 11; c.box(x, base - 7, 9, 10, stone[3], INK); c.rect(x + 1, base - 6, 7, 3, paint); });
  c.outline(INK);
  return c;
}

function office(plans: boolean, lit: boolean): Canvas {
  const c = house({ half: 72, depth: 54, rise: 40, wall: 46, roof: orangeRoof, walls: "plaster", chimney: 40 });
  const { cx, base } = centre(c);
  door(c, cx, base, 20, 32);
  for (const x of [cx - 47, cx + 32]) glowingWindow(c, x, base - 36, 16, 14, false, lit);
  const sheet = (x: number, y: number, w: number, h: number) => { c.box(x, y, w, h, "#5d8fa8", INK); c.box(x + 3, y + 3, w - 6, h - 6, "#5d8fa8", "#e6f1f1"); c.rect(x + w / 2, y + 3, 1, h - 6, "#e6f1f1"); };
  if (plans) { sheet(cx - 25, base - 38, 12, 14); sheet(cx + 14, base - 38, 12, 14); sheet(cx - 9, base - 66, 19, 15); sheet(cx - 25, base - 20, 12, 11); sheet(cx + 14, base - 20, 12, 11); }
  else c.box(cx - 9, base - 66, 19, 15, plaster[1], plaster[0]);
  c.outline(INK);
  return c;
}

function shelves(labels: boolean): Canvas {
  const c = new Canvas(66, 56);
  c.box(2, 3, 62, 50, wood[1], INK);
  for (const y of [4, 20, 36, 49]) { c.box(1, y, 64, 5, wood[5], INK); }
  c.box(1, 2, 5, 52, wood[4], INK); c.box(60, 2, 5, 52, wood[3], INK);
  if (labels) for (const y of [21, 37]) for (const x of [11, 28, 45]) {
    c.box(x - 1, y - 11, 13, 11, wood[3 + (x % 2)], INK);
    c.box(x + 1, y - 8, 9, 6, plaster[3], plaster[0]); c.rect(x + 3, y - 6, 5, 1, INK);
  }
  c.outline(INK);
  return c;
}

/** A painted sign. Before it is corrected, it shows a hamster. */
function toolSign(right: boolean): Canvas {
  const c = new Canvas(92, 74), { cx, base } = centre(c);
  for (const x of [cx - 26, cx + 21]) c.box(x, base - 34, 6, 34, wood[2], INK);
  c.box(cx - 38, base - 62, 77, 40, (x, y) => ((y - base) % 13 === 0 ? wood[3] : hash(x >> 2, y, 6) > 0.9 ? wood[4] : wood[5]), INK);
  c.rect(cx - 36, base - 60, 73, 2, "#f4dcab");
  const y = base - 43;
  if (right) for (const x of [cx - 27, cx - 13]) { c.box(x + 1, y - 5, 4, 16, "#a63d2e", INK); c.box(x - 3, y - 9, 12, 7, stone[3], INK); }
  else {
    // Round, happy and in the wrong place
    c.ellipse(cx - 19, y + 1, 12, 9, INK); c.ellipse(cx - 19, y + 1, 11, 8, "#d9984e"); c.ellipse(cx - 17, y + 4, 7, 5, "#fbf3df");
    for (const x of [cx - 26, cx - 13]) { c.ellipse(x, y - 7, 3, 3, INK); c.ellipse(x, y - 7, 2, 2, "#e8a98c"); }
    c.rect(cx - 24, y - 2, 2, 3, INK); c.rect(cx - 16, y - 2, 2, 3, INK); c.rect(cx - 20, y + 1, 2, 2, "#c95d5d");
  }
  handSaw(c, cx + 12, y - 4);
  c.outline(INK);
  return c;
}

function handcart(full: boolean): Canvas {
  const c = new Canvas(78, 48);
  if (full) {
    hammer(c, 24, 4); handSaw(c, 38, 7); c.rect(33, 5, 2, 12, wood[4]);
    c.box(18, 14, 40, 16, "#c8432e", INK); c.rect(19, 15, 38, 2, "#e2694a"); c.box(33, 18, 10, 6, window[1], INK);
  }
  c.line(60, 28, 76, 20, wood[3], 3);
  c.box(8, 24, 54, 13, (x) => (x % 9 === 0 ? wood[1] : wood[4]), INK);
  for (const x of [20, 50]) { c.ellipse(x, 38, 8.5, 8.5, INK); c.ellipse(x, 38, 7.5, 7.5, wood[2]); c.ellipse(x, 38, 5, 5, wood[5]); c.line(x - 5, 38, x + 5, 38, wood[2]); c.line(x, 33, x, 43, wood[2]); c.ellipse(x, 38, 1.6, 1.6, INK); }
  c.outline(INK);
  return c;
}

function toolsOnGround(): Canvas {
  const c = new Canvas(46, 24);
  handSaw(c, 8, 12);
  c.line(28, 6, 40, 14, wood[4], 2); c.box(25, 3, 7, 6, stone[3], INK);
  c.rect(27, 18, 10, 2, stone[2]); c.box(36, 17, 7, 4, "#c8432e", INK);
  c.outline(INK);
  return c;
}

function rubbish(big: boolean): Canvas {
  const c = new Canvas(big ? 104 : 56, big ? 54 : 30);
  const next = random(big ? 14 : 15), w = c.width, h = c.height;
  c.ellipse(w / 2, h - 7, w * 0.44, 6, "#7d6748");
  for (let i = 0; i < (big ? 26 : 9); i++) {
    const t = next(), y = h - 6 - t * (h * 0.62), x = w / 2 + (next() - 0.5) * w * 0.72 * (1 - t * 0.7);
    const length = 9 + next() * 13, slope = (next() - 0.5) * 14;
    c.line(x - length / 2, y - slope / 2, x + length / 2, y + slope / 2, INK, 5);
    c.line(x - length / 2, y - slope / 2, x + length / 2, y + slope / 2, [wood[2], wood[3], stone[2], wood[4]][Math.floor(next() * 4)], 3);
  }
  if (big) { c.box(62, 24, 19, 17, wood[3], INK); c.line(63, 25, 80, 40, wood[1], 2); c.box(24, 10, 4, 24, wood[4], INK); c.box(24, 20, 17, 5, wood[4], INK); c.box(37, 22, 4, 14, wood[4], INK); }
  c.outline(INK);
  return c;
}

function flowerBed(): Canvas {
  const c = new Canvas(92, 34);
  c.ellipse(46, 23, 41, 8, "#6b4a2b"); c.ellipse(46, 21, 39, 7, "#7d5530");
  foliage(c, [14, 30, 46, 62, 78].map((x, i) => ({ x, y: 17 - (i % 2) * 2, r: 9 })), bush, 33, 0.12);
  const next = random(44);
  for (let i = 0; i < 26; i++) flower(c, 8 + next() * 76, 8 + next() * 15, ["#f3ecff", "#f1cf5a", "#e2694a", "#a9a0e8"][i % 4]);
  for (let x = 6; x < 90; x += 11) { c.ellipse(x, 28, 5, 3.4, INK); c.ellipse(x, 28, 4, 2.6, stone[3]); }
  c.outline(INK);
  return c;
}

function papers(): Canvas {
  const c = new Canvas(44, 22);
  for (const [x, y] of [[3, 9], [17, 3], [28, 11]]) { c.box(x, y, 13, 9, "#5d8fa8", INK); c.rect(x + 2, y + 2, 9, 1, "#e6f1f1"); c.rect(x + 2, y + 5, 6, 1, "#e6f1f1"); }
  c.outline(INK);
  return c;
}

function gate(open: boolean): Canvas {
  const c = new Canvas(100, 62);
  for (const x of [8, 82]) {
    c.box(x, 12, 11, 48, (px, py) => (py % 6 === 0 ? stone[1] : stone[px < x + 5 ? 3 : 2]), INK);
    c.box(x - 2, 8, 15, 6, stone[4], INK);
    c.box(x + 2, 0, 7, 9, open ? window[2] : "#5f707b", INK);
  }
  const leafAt = (x: number, w: number) => { for (const y of [24, 42]) c.box(x, y, w, 5, wood[4], INK); for (let k = 0; k < w; k += 7) c.box(x + k, 18, 5, 40, wood[3], INK); };
  if (open) { leafAt(19, 8); leafAt(74, 8); } else { leafAt(19, 31); leafAt(51, 31); c.box(46, 33, 9, 9, window[1], INK); }
  c.outline(INK);
  return c;
}

/** A soft woodland path, with sawdust trodden into the earth. */
function dirtPath(c: Canvas, path: Point[], seed: number): void {
  for (const [key, { along, side }] of measure(path)) {
    const x = key % MAP_WIDTH, y = Math.floor(key / MAP_WIDTH);
    const edge = HALF_PATH - 1 + (noise(along / 5, side > 0 ? 1 : 5, seed) - 0.5) * 6;
    const d = edge - Math.abs(side);
    if (d < 0) continue;
    const n = noise(x / 9, y / 6, seed) * 0.6 + noise(x / 3, y / 2, seed + 1) * 0.4;
    c.set(x, y, d < 1.3 ? autumn[0] : d < 3 ? dust[0] : n > 0.62 ? dust[3] : n < 0.36 ? dust[1] : dust[2]);
    if (hash(x, y, seed) > 0.992) { c.set(x, y, dust[0]); c.set(x + 1, y, dust[4]); }
  }
}

export function workshopGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT);
  const next = random(8);
  // Sawdust collects where people work
  const patches = [[318, 420, 150, 46], [806, 520, 104, 32], [716, 672, 80, 24], [846, 268, 100, 28], [520, 510, 60, 18], [1020, 440, 96, 32]];
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const n = noise(x / 90, y / 46, 11) * 0.62 + noise(x / 26, y / 15, 12) * 0.26 + noise(x / 5, y / 3, 13) * 0.12;
    c.set(x, y, n < 0.4 ? autumn[1] : n > 0.66 ? autumn[3] : autumn[2]);
    const near = Math.max(...patches.map(([px, py, rx, ry]) => 1 - Math.hypot((x - px) / rx, (y - py) / ry)));
    const d = near + (noise(x / 14, y / 8, 21) - 0.5) * 0.7 + (noise(x / 3, y / 2, 22) - 0.5) * 0.25;
    if (d > 0.22) c.set(x, y, d > 0.55 ? dust[3] : d > 0.27 ? dust[2] : dust[1]);
  }
  for (let i = 0; i < 1100; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? autumn[0] : autumn[4];
    c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color);
  }
  // Fallen leaves, mostly under the trees
  const trees = workshopLayout.objects.filter((o) => /^(tree|birch)-(gold|red)$/.test(o.image));
  for (const tree of trees) for (let i = 0; i < 46; i++) {
    const ramp = tree.image.endsWith("red") ? ember : gold, x = tree.x + (next() + next() - 1) * 74, y = tree.y + (next() + next() - 1) * 30, shade = 2 + Math.floor(next() * 3);
    c.set(x, y, ramp[shade]); c.set(x + 1, y, ramp[shade - 1]);
  }
  // The stream
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 40; x < 210; x++) {
    const d = 27 + (noise(x / 6, y / 7, 5) - 0.5) * 6 - Math.abs(x - streamX(y));
    if (d < 0) continue;
    c.set(x, y, d < 2.5 ? "#6b5a30" : d < 5 ? "#9a865a" : d < 6.5 ? water[5] : d < 12 ? water[4] : noise(x / 7, y / 22, 6) > 0.55 ? water[3] : water[2]);
  }
  for (let y = 10; y < MAP_HEIGHT; y += 16 + next() * 30) for (const s of [-1, 1]) if (Math.abs(y - 446) > 34 && next() < 0.7) rock(c, streamX(y) + s * 27, y, 3 + Math.floor(next() * 5));

  dirtPath(c, smoothPath(workshopLayout.exitPath), 31);
  dirtPath(c, mainPath(workshopLayout), 32);

  // Footbridge
  for (let x = 78; x < 160; x++) for (let y = 428; y < 466; y++) {
    const k = (x - 78) % 9;
    c.set(x, y, k === 0 ? wood[0] : k === 1 ? wood[5] : k > 6 ? wood[2] : hash(x, y >> 3, 4) > 0.9 ? wood[3] : wood[4]);
  }
  for (const y of [424, 464]) { c.box(74, y, 90, 5, wood[4], INK); for (const x of [74, 116, 158]) c.box(x, y - 8, 6, 14, wood[3], INK); }
  for (const [x, y, r] of [[470, 640, 7], [484, 646, 4], [780, 640, 6], [1090, 470, 7], [560, 330, 6], [980, 540, 6], [256, 640, 7], [1190, 560, 8]]) rock(c, x, y, r);
  castShadows(c, workshopLayout);
  return c;
}

export const workshopImages = (): Record<string, Canvas> => ({
  "work-hall": grounded(workHall(false), 118, 10),
  "work-hall-1": grounded(workHall(true, 0), 118, 10),
  "work-hall-2": grounded(workHall(true, 0.22), 118, 10),
  "tool-shed": grounded(shed(false), 72, 8),
  "tool-shed-tools": grounded(shed(true), 72, 8),
  "paint-room": grounded(paintRoom(false), 62, 8),
  "paint-room-color": grounded(paintRoom(true), 62, 8),
  office: grounded(office(false, false), 80, 9),
  "office-plans": grounded(office(true, false), 80, 9),
  "office-lit": grounded(office(true, true), 80, 9),
  shelves: grounded(shelves(false), 38, 4),
  "shelves-labels": grounded(shelves(true), 38, 4),
  "sign-hamster": grounded(toolSign(false), 34, 4),
  "sign-hammer": grounded(toolSign(true), 34, 4),
  handcart: grounded(handcart(false), 42, 5),
  "handcart-full": grounded(handcart(true), 42, 5),
  "tools-ground": toolsOnGround(),
  rubbish: rubbish(true),
  "rubbish-small": rubbish(false),
  "flower-bed": flowerBed(),
  papers: papers(),
  "gate-closed": grounded(gate(false), 48, 4),
  "gate-open": grounded(gate(true), 48, 4),
});
