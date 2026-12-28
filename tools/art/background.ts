import { Canvas, hash, noise, random } from "./canvas.ts";
import { type Layout, MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { shoreline, villageLayout } from "../../src/content/village/layout.ts";
import { mainPath } from "../../src/map/directories.ts";
import { type Point, smoothPath } from "../../src/map/path.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, bush, grass, stone, tile, water, wood } from "./palette.ts";

export const HALF_PATH = 15;

/** For every pixel near a path: distance along it and signed distance from its centre. */
export function measure(path: Point[]): Map<number, { along: number; side: number }> {
  const found = new Map<number, { along: number; side: number }>();
  let along = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
    for (let y = Math.floor(a.y - 22); y <= a.y + 22; y++) for (let x = Math.floor(a.x - 22); x <= a.x + 22; x++) {
      if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) continue;
      const t = Math.max(0, Math.min(length, (x - a.x) * dx + (y - a.y) * dy));
      const distance = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
      const key = y * MAP_WIDTH + x;
      const old = found.get(key);
      if (distance > 22 || (old && Math.abs(old.side) <= distance)) continue;
      const side = (x - a.x) * dy - (y - a.y) * dx >= 0 ? 1 : -1;
      found.set(key, { along: along + t, side: side * distance });
    }
    along += length;
  }
  return found;
}

export function drawPath(c: Canvas, path: Point[], seed: number, ramp = tile): void {
  const pixels = measure(path);
  for (const [key, { along, side }] of pixels) {
    const x = key % MAP_WIDTH, y = Math.floor(key / MAP_WIDTH);
    if (Math.abs(side) > HALF_PATH) continue;
    const column = Math.floor((side + HALF_PATH) / 10), row = Math.floor(along / 10);
    const u = (side + HALF_PATH) % 10, v = along % 10;
    const tone = hash(column, row, seed);
    const shade = tone > 0.8 ? 4 : tone < 0.16 ? 2 : 3;
    c.set(x, y, u < 1 || v < 1 ? ramp[1] : u < 2 || v < 2 ? ramp[Math.min(4, shade + 1)] : ramp[shade]);
    if (tone > 0.93 && Math.abs(u - v) < 0.8) c.set(x, y, ramp[1]);
    if (Math.abs(side) > HALF_PATH - 1.2) c.set(x, y, ramp[0]);
  }
  // Leafy border on both sides
  const next = random(seed + 40);
  const greens = [bush[0], bush[1], bush[2], bush[3]];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const offset = HALF_PATH + 0.4 + next() * 3;
      const x = a.x + ((b.y - a.y) / length) * offset * s, y = a.y - ((b.x - a.x) / length) * offset * s;
      const p = pixels.get(Math.round(y) * MAP_WIDTH + Math.round(x));
      if (p && Math.abs(p.side) < HALF_PATH - 1) continue;
      c.set(x, y, greens[Math.floor(next() * 4)]);
      c.set(x + 1, y, greens[Math.floor(next() * 3)]);
      if (next() > 0.985) flower(c, x, y, next() < 0.5 ? "#a9a0e8" : "#f3ecff");
    }
  }
}

function drawBridge(c: Canvas): void {
  const cx = 760;
  for (let y = 0; y < 196; y++) for (let x = cx - 24; x <= cx + 24; x++) {
    const row = Math.floor(y / 11), k = y % 11;
    const ragged = Math.floor(hash(row, 1, 8) * 3), ragged2 = Math.floor(hash(row, 2, 8) * 3);
    if (x < cx - 22 + ragged || x > cx + 22 - ragged2) continue;
    const grain = hash(Math.floor(x / 8), y, 4) > 0.9;
    c.set(x, y, k === 0 ? wood[0] : k === 1 ? wood[5] : k > 8 ? wood[2] : grain ? wood[3] : wood[4]);
  }
  for (const x of [cx - 27, cx + 22]) {
    c.rect(x + 1, 0, 3, 196, (px) => wood[px === x + 1 ? 4 : 2]);
    for (let y = 4; y < 200; y += 46) c.box(x, y, 6, 22, (px) => wood[px < x + 3 ? 4 : 2], INK);
  }
}

/** Soft shadows, falling to the lower right. Objects that come and go carry their own shadow. */
export function castShadows(c: Canvas, layout: Layout): void {
  const s = new Canvas(MAP_WIDTH, MAP_HEIGHT);
  for (const o of layout.objects) {
    if (o.from || o.until) continue;
    const [rx, ry] = shadowSize(o.image);
    s.ellipse(o.x + rx * 0.16, o.y - 2, rx, ry, (x, y) => (s.alpha(x, y) ? null : SHADOW));
  }
  for (let i = 3; i < s.data.length; i += 4) if (s.data[i]) s.data[i] = 78;
  c.draw(s, 0, 0);
}

const SHADOW = "#33421c";
const shadowSizes: Record<string, [number, number]> = { oak: [86, 24], cottage: [96, 16], cabin: [76, 14], hall: [118, 18], well: [36, 9], cypress: [20, 7], hedge: [44, 6], owl: [13, 4], "stone-lamp": [9, 3], coal: [28, 5], "castle-wall": [1, 1], "knight-statue": [14, 4], target: [15, 4], "fountain-1": [56, 12], "rose-bush": [26, 6], hay: [18, 5], transformer: [24, 6], rowboat: [1, 1], "sailboat-1": [1, 1], "sailboat-2": [1, 1], anchor: [12, 3], "fish-net": [22, 4] };
function shadowSize(image: string): [number, number] {
  return shadowSizes[image] ?? (image.startsWith("tree") ? [44, 13] : image.startsWith("birch") ? [28, 9] : image.startsWith("stall") ? [44, 8] : image === "fence" ? [52, 4] : image === "lamp" ? [9, 3] : [22, 6]);
}

export function villageGround(): Canvas {
  const { objects, exitPath } = villageLayout;
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT);
  const next = random(5);
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const shore = shoreline(x) + (noise(x / 5, 0, 4) - 0.5) * 7;
    if (y < shore) {
      const depth = (shore - y) / 150 + (noise(x / 40, y / 12, 2) - 0.5) * 0.18;
      let color = water[depth > 0.95 ? 0 : depth > 0.6 ? 1 : depth > 0.28 ? 2 : 3];
      if (shore - y < 12) color = water[4];
      if (shore - y < 7) color = "#8b7a55";
      if (shore - y < 4) color = "#5f5a34";
      if (shore - y >= 12 && shore - y < 14) color = water[5];
      c.set(x, y, color);
      continue;
    }
    const n = noise(x / 90, y / 46, 1) * 0.62 + noise(x / 26, y / 15, 2) * 0.26 + noise(x / 5, y / 3, 3) * 0.12;
    c.set(x, y, n < 0.4 ? grass[1] : n > 0.66 ? grass[3] : grass[2]);
  }

  // Grass tufts, small flowers and fallen leaves
  const open = (x: number, y: number) => y > shoreline(x) + 10;
  for (let i = 0; i < 1500; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT;
    if (!open(x, y)) continue;
    const color = next() < 0.55 ? grass[0] : grass[4];
    c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); c.line(x + 4, y, x + 5, y - 2, color);
  }
  for (let i = 0; i < 46; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT;
    const petal = ["#f8f4e6", "#a9a0e8", "#f3cf62"][Math.floor(next() * 3)];
    for (let k = 0; k < 5; k++) {
      const fx = x + (next() - 0.5) * 26, fy = y + (next() - 0.5) * 14;
      if (open(fx, fy)) { c.set(fx, fy + 2, grass[0]); flower(c, fx, fy, petal); }
    }
  }
  for (const tree of objects.filter((o) => o.image.includes("gold"))) for (let i = 0; i < 20; i++) {
    const x = tree.x + (next() - 0.5) * 78, y = tree.y + (next() - 0.4) * 28;
    if (open(x, y)) { c.set(x, y, "#d8a83c"); c.set(x + 1, y, "#bd8a2c"); }
  }

  // Shore stones and reeds
  for (let x = 6; x < 900; x += 14 + next() * 40) {
    if (Math.abs(x - 760) < 44) continue;
    const y = shoreline(x) - 2;
    if (next() < 0.6) rock(c, x, y, 4 + Math.floor(next() * 6));
    else foliage(c, [{ x, y, r: 7 + next() * 5 }], bush, Math.floor(x), 0.12);
  }
  for (const [x, y, r] of [[630, 506, 8], [644, 512, 5], [520, 512, 6], [1158, 560, 7], [1172, 566, 4], [84, 742, 6], [742, 700, 7], [326, 470, 5], [866, 690, 8], [880, 696, 5]]) rock(c, x, y, r);

  drawBridge(c);
  drawPath(c, smoothPath(exitPath), 21);
  drawPath(c, mainPath(villageLayout), 9);

  // Stepping stones from the doors to the path
  const steps = (points: number[][]) => points.forEach(([x, y]) => {
    c.ellipse(x, y + 1, 8, 5, grass[0]);
    c.ellipse(x, y, 7, 4, (px, py) => stone[py < y - 1 ? 4 : px > x + 3 ? 2 : 3]);
  });
  steps([[190, 630], [193, 642], [372, 442], [384, 456], [378, 472], [388, 488], [382, 505], [394, 522], [392, 540], [398, 556], [1074, 346]]);

  // Vegetable garden
  for (let row = 0; row < 4; row++) {
    const y = 656 + row * 22;
    c.ellipse(1088, y + 7, 84, 8, (x, py) => (py > y + 10 ? "#5f3d22" : hash(x >> 1, py, 5) > 0.8 ? "#9a6b3e" : "#7d5330"));
    for (let x = 1014; x < 1166; x += 15) {
      if (row % 2) { c.ellipse(x, y + 5, 5, 4, "#4a6b2c"); c.ellipse(x - 1, y + 4, 4, 3, "#8bab4d"); c.ellipse(x - 1, y + 3, 2, 1.4, "#bccb74"); }
      else { c.ellipse(x, y + 6, 4.5, 3.6, "#a4471a"); c.ellipse(x - 1, y + 5, 3.4, 2.6, "#dd7a30"); c.line(x, y + 2, x + 1, y, "#4a6b2c"); }
    }
  }

  castShadows(c, villageLayout);
  return c;
}
