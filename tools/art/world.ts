import { Canvas, hash, noise, random } from "./canvas.ts";
import { WORLD_HEIGHT, WORLD_WIDTH, worldPlaces as allPlaces } from "../../src/content/places.ts";
import { smoothPath } from "../../src/map/path.ts";
import { foliage, rock } from "./nature.ts";
import { INK, bush, gold, grass, leaf, orangeRoof, plaster, slateRoof, stone, tealRoof, tile, water, window, wood } from "./palette.ts";

/** The places on the big island, which one road connects. */
const worldPlaces = allPlaces.filter((p) => !p.byBoat);
const BIG_ISLAND = 480; // the part of the map where it lies
const mountain = ["#3b3450", "#524966", "#6b6180", "#867c98", "#a49ab0", "#c5bccb"];
const purpleRoof = ["#3f2c4f", "#5a4070", "#75578c", "#9175a6", "#b096c0"];
const brick = ["#6e2f20", "#8f4430", "#a9583f", "#c27455"];

/** A small house in the same view as the village houses. */
function miniHouse(c: Canvas, cx: number, base: number, half: number, depth: number, rise: number, wall: number, roof: string[], walls: string[]): void {
  const apex = base - wall - rise;
  const edge = (x: number) => apex + (Math.abs(x - cx) / half) * rise;
  for (let x = cx - half + 4; x <= cx + half - 4; x++) for (let y = Math.round(edge(x)); y <= base; y++) {
    c.set(x, y, y < edge(x) + 5 ? walls[0] : y > base - 3 ? stone[2] : x > cx + half * 0.4 ? walls[1] : walls[2]);
  }
  for (let x = cx - half; x <= cx + half; x++) {
    const left = x < cx, front = Math.round(edge(x)) + 2, column = Math.floor(Math.abs(x - cx) / 6);
    for (let y = front - depth; y <= front; y++) {
      const row = Math.floor((front - y + column * 2) / 5);
      const seam = Math.abs(x - cx) % 6 === 0 || (front - y + column * 2) % 5 === 0;
      c.set(x, y, y >= front - 1 ? roof[0] : roof[seam ? 1 : (left ? 3 : 2) + (hash(column, row, left ? 1 : 2) > 0.7 ? 1 : 0)]);
    }
  }
  c.rect(cx - 1, apex - depth + 2, 3, depth, roof[4]);
}
const pane = (c: Canvas, x: number, y: number, w = 6, h = 6) => { c.box(x - 1, y - 1, w + 2, h + 2, window[2], INK); c.rect(x + w / 2, y, 1, h, wood[1]); };
const doorway = (c: Canvas, cx: number, base: number, w = 8, h = 11) => { c.box(cx - w / 2 - 1, base - h, w + 2, h + 1, wood[2], INK); c.set(cx + w / 2 - 2, base - h / 2, window[1]); };

const drawings: Record<string, (c: Canvas, x: number, y: number) => void> = {
  village(c, x, y) {
    miniHouse(c, x - 17, y - 8, 17, 14, 11, 11, slateRoof, [wood[2], wood[3], wood[4]]);
    pane(c, x - 27, y - 16, 5, 5);
    miniHouse(c, x + 6, y, 21, 17, 14, 13, orangeRoof, plaster);
    pane(c, x - 7, y - 9); pane(c, x + 14, y - 9); doorway(c, x + 6, y);
  },
  workshop(c, x, y) {
    miniHouse(c, x, y, 26, 18, 13, 16, slateRoof, [wood[2], wood[3], wood[4]]);
    c.box(x - 12, y - 14, 24, 15, "#4a3122", INK);
    c.rect(x - 8, y - 6, 16, 2, wood[4]); c.rect(x - 7, y - 4, 2, 4, wood[2]); c.rect(x + 5, y - 4, 2, 4, wood[2]);
    c.rect(x - 4, y - 9, 8, 3, stone[3]); c.rect(x - 2, y - 7, 4, 1, stone[1]);
    for (const [dx, dy] of [[-31, 0], [-26, 0], [-28, -4]]) { c.ellipse(x + dx, y + dy - 2, 2.8, 2.6, INK); c.ellipse(x + dx, y + dy - 2, 1.8, 1.7, wood[5]); }
  },
  library(c, x, y) {
    miniHouse(c, x, y, 28, 17, 13, 18, purpleRoof, plaster);
    for (const dx of [-21, -11, 9, 19]) { c.box(x + dx - 1, y - 17, 5, 18, plaster[3], plaster[0]); }
    doorway(c, x, y, 9, 13);
    pane(c, x - 16, y - 11, 4, 6); pane(c, x + 14, y - 11, 4, 6);
    c.box(x - 6, y - 25, 6, 5, "#c8432e", INK); c.box(x, y - 25, 6, 5, "#3b7f84", INK);
  },
  factory(c, x, y) {
    for (const dx of [13, 23]) { c.box(x + dx, y - 48, 7, 30, (_px, py) => (py % 4 ? brick[2] : brick[1]), INK); c.rect(x + dx, y - 48, 7, 3, stone[1]); c.ellipse(x + dx + 6, y - 53, 5, 3, "#e8e2d6", 0.8); c.ellipse(x + dx + 11, y - 57, 4, 2.4, "#e8e2d6", 0.6); }
    c.box(x - 30, y - 22, 62, 23, (px, py) => (py % 4 === 0 || (px + (Math.floor(py / 4) % 2) * 3) % 7 === 0 ? brick[1] : brick[2]), INK);
    for (let i = 0; i < 3; i++) { const l = x - 30 + i * 14; c.polygon([[l, y - 22], [l, y - 34], [l + 14, y - 22]], tealRoof[2]); c.rect(l, y - 33, 2, 11, window[2]); c.line(l, y - 34, l + 14, y - 22, tealRoof[0]); }
    for (const dx of [-25, -14, 14, 24]) pane(c, x + dx, y - 13, 5, 5);
    doorway(c, x + 3, y, 9, 13);
  },
  castle(c, x, y) {
    const wall = (px: number, py: number) => (py % 5 === 0 || (px + (Math.floor(py / 5) % 2) * 4) % 8 === 0 ? stone[1] : stone[hash(px >> 3, Math.floor(py / 5), 3) > 0.6 ? 3 : 2]);
    c.box(x - 13, y - 48, 27, 34, wall, INK);
    for (let i = 0; i < 4; i++) c.box(x - 13 + i * 7, y - 52, 5, 6, stone[3], INK);
    c.box(x - 28, y - 24, 57, 25, wall, INK);
    for (let i = 0; i < 6; i++) c.box(x - 18 + i * 7, y - 28, 5, 6, stone[3], INK);
    for (const dx of [-32, 20]) {
      c.box(x + dx, y - 38, 13, 39, wall, INK);
      c.polygon([[x + dx - 2, y - 38], [x + dx + 6, y - 56], [x + dx + 14, y - 38]], (px) => (px < x + dx + 6 ? tealRoof[3] : tealRoof[1]));
      c.rect(x + dx + 6, y - 62, 1, 7, INK); c.rect(x + dx + 7, y - 62, 6, 4, "#d9573d");
      c.rect(x + dx + 5, y - 28, 3, 6, INK);
    }
    pane(c, x - 3, y - 42, 6, 7);
    c.box(x - 7, y - 16, 15, 17, wood[1], INK); for (let i = 0; i < 4; i++) c.rect(x - 5 + i * 3, y - 15, 1, 15, stone[1]); c.rect(x - 6, y - 9, 13, 1, stone[1]);
  },
  "power-station"(c, x, y) {
    c.box(x + 4, y - 18, 28, 19, (px, py) => (py % 4 === 0 || px % 7 === 0 ? stone[2] : stone[3]), INK);
    c.box(x + 2, y - 23, 32, 7, slateRoof[2], INK);
    c.polygon([[x + 19, y - 15], [x + 13, y - 7], [x + 17, y - 7], [x + 14, y - 1], [x + 23, y - 9], [x + 18, y - 9], [x + 22, y - 15]], window[1]);
    c.polygon([[x - 21, y], [x - 17, y - 36], [x - 5, y - 36], [x - 1, y]], (px) => plaster[px < x - 12 ? 3 : px < x - 6 ? 2 : 1]);
    c.polygon([[x - 19, y - 36], [x - 11, y - 46], [x - 3, y - 36]], orangeRoof[2]);
    doorway(c, x - 11, y, 7, 10); pane(c, x - 13, y - 22, 4, 5);
    for (const [dx, dy] of [[15, -15], [15, 15], [-15, 15], [-15, -15]]) {
      const hx = x - 11, hy = y - 36;
      c.line(hx, hy, hx + dx, hy + dy, wood[1], 2);
      c.polygon([[hx + dx * 0.3, hy + dy * 0.3], [hx + dx, hy + dy], [hx + dx - Math.sign(dy) * 5, hy + dy + Math.sign(dx) * 1], [hx + dx * 0.3 - Math.sign(dy) * 4, hy + dy * 0.3 + Math.sign(dx) * 3]], "#f8efd8");
    }
    c.ellipse(x - 11, y - 36, 2.4, 2.4, wood[2]);
  },
  harbour(c, x, y) {
    c.polygon([[x - 22, y], [x - 18, y - 42], [x - 8, y - 42], [x - 4, y]], (px, py) => (Math.floor((y - py) / 9) % 2 ? (px < x - 13 ? "#d9573d" : "#a83a28") : px < x - 13 ? "#f8efd8" : "#d8c8a6"));
    c.box(x - 20, y - 52, 14, 11, window[2], INK); c.rect(x - 14, y - 51, 1, 9, wood[1]);
    c.polygon([[x - 22, y - 52], [x - 13, y - 60], [x - 4, y - 52]], tealRoof[1]);
    doorway(c, x - 13, y, 6, 9);
    miniHouse(c, x + 12, y, 14, 11, 9, 9, tealRoof, plaster); doorway(c, x + 12, y, 6, 8);
  },
  mines(c, x, y) {
    const shade = (px: number, py: number, middle: number) => mountain[Math.max(1, Math.min(5, Math.round(3.4 - (px - middle) / 9 + (hash(px >> 2, py >> 2, 6) - 0.5) * 1.6)))];
    c.polygon([[x - 30, y], [x - 22, y - 22], [x - 12, y - 32], [x - 4, y - 20], [x + 4, y]], (px, py) => shade(px, py, x - 14));
    c.polygon([[x - 14, y], [x - 4, y - 28], [x + 5, y - 44], [x + 14, y - 30], [x + 28, y]], (px, py) => shade(px, py, x + 5));
    c.polygon([[x + 1, y - 37], [x + 5, y - 43], [x + 9, y - 37], [x + 6, y - 35]], mountain[5]);
    // The mouth of the mine, the lift and a crystal
    c.box(x - 8, y - 14, 17, 15, "#1f1a2b", INK); c.rect(x - 10, y - 16, 21, 3, wood[4]); c.rect(x - 9, y - 13, 3, 14, wood[3]); c.rect(x + 7, y - 13, 3, 14, wood[3]); c.rect(x - 1, y - 10, 3, 4, window[2]);
    for (const s of [-1, 1]) c.line(x - 21, y - 31, x - 21 + s * 7, y, wood[1], 2); c.line(x - 25, y - 14, x - 17, y - 14, wood[2]); c.ellipse(x - 21, y - 33, 6, 6, INK); c.ellipse(x - 21, y - 33, 4.6, 4.6, "#d9404c"); c.ellipse(x - 21, y - 33, 2, 2, INK);
    c.polygon([[x + 17, y], [x + 16, y - 9], [x + 19, y - 14], [x + 22, y - 9], [x + 22, y]], "#4cc2c0"); c.rect(x + 18, y - 9, 1, 8, "#8ff0e2");
  },
};

export function world(): Canvas {
  const c = new Canvas(WORLD_WIDTH, WORLD_HEIGHT);
  const inland = (x: number, y: number) => 1 - (Math.abs((x - 240) / 212) ** 3.4 + Math.abs((y - 156) / 122) ** 3.4) + (noise(x / 26, y / 26, 7) - 0.5) * 0.62 + (noise(x / 7, y / 7, 8) - 0.5) * 0.12;
  // The small island of the mines, far from the road
  const mine = allPlaces.find((p) => p.byBoat)!;
  const small = (x: number, y: number) => 1 - ((x - mine.x) / 39) ** 2 - ((y - mine.y + 8) / 27) ** 2 + (noise(x / 9, y / 9, 9) - 0.5) * 0.5;
  for (let y = 0; y < WORLD_HEIGHT; y++) for (let x = 0; x < WORLD_WIDTH; x++) {
    const d = Math.max(inland(x, y), small(x, y));
    // The water gets deep at the edges of the picture, so it has no hard border
    const edge = Math.min(x, WORLD_WIDTH - 1 - x, y, WORLD_HEIGHT - 1 - y), sea = d - Math.max(0, 1 - (edge + (noise(x / 14, y / 14, 11) - 0.5) * 10) / 24) * 1.1;
    if (d < 0.1) c.set(x, y, d > 0.075 ? water[5] : sea > -0.04 ? water[4] : sea > -0.2 ? water[3] : sea > -0.5 ? water[2] : sea > -0.95 ? water[1] : water[0]);
    else if (d < 0.17) c.set(x, y, d < 0.115 ? "#8b7a55" : "#e6d3a0");
    else {
      const n = noise(x / 44, y / 26, 1) * 0.7 + noise(x / 9, y / 6, 2) * 0.3;
      c.set(x, y, n < 0.4 ? grass[1] : n > 0.64 ? grass[3] : grass[2]);
    }
  }
  const next = random(12);
  for (let i = 0; i < 260; i++) { const x = next() * BIG_ISLAND, y = next() * WORLD_HEIGHT; if (inland(x, y) > 0.22) { c.set(x, y, grass[0]); c.set(x + 1, y - 1, grass[0]); } }

  const route = smoothPath(worldPlaces.map((p, i) => ({ x: p.x + (i % 2 ? 2 : -2), y: p.y + 5 })));
  for (const [r, color] of [[4, "#6d7f38"], [3, tile[0]], [2, tile[3]]] as const) for (const p of route) c.ellipse(p.x, p.y, r, r * 0.8, color);
  route.forEach((p, i) => { if (i % 5 === 0) c.set(p.x, p.y, tile[1]); });

  // The dock and a boat at the harbour
  c.box(430, 212, 34, 7, (x) => (x % 5 ? wood[4] : wood[1]), INK);
  c.polygon([[440, 246], [466, 246], [461, 254], [445, 254]], wood[2]); c.rect(452, 226, 2, 20, wood[1]);
  c.polygon([[455, 228], [455, 243], [466, 243]], "#f8efd8"); c.polygon([[450, 231], [450, 243], [442, 243]], "#e2d0ad");
  c.rect(438, 255, 30, 1, water[5]);

  // The way of the boat to the mines
  const crossing = smoothPath([{ x: 466, y: 214 }, { x: 492, y: 204 }, { x: 506, y: 180 }, { x: 498, y: 158 }]);
  crossing.forEach((p, i) => { if (i % 5 < 2) c.rect(p.x, p.y, 2, 1, "#e2f4ec"); });
  c.polygon([[500, 193], [517, 192], [513, 198], [504, 198]], wood[2]); c.rect(508, 180, 1, 13, wood[1]); c.polygon([[510, 181], [510, 191], [517, 191]], "#f8efd8"); c.rect(501, 199, 15, 1, water[5]);

  // Woods and rocks, away from the road and the places
  const spots: [number, number][] = [];
  for (let i = 0; i < 2600 && spots.length < 74; i++) {
    const x = 20 + next() * 440, y = 26 + next() * 256;
    if (inland(x, y) < 0.34 || inland(x, y - 8) < 0.24) continue;
    if (worldPlaces.some((p) => Math.abs(p.x - x) < 47 && y > p.y - 66 && y < p.y + 27)) continue;
    if (route.some((p) => Math.hypot(p.x - x, p.y - y) < 13) || spots.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.4) < 10)) continue;
    spots.push([x, y]);
  }
  const things: { y: number; draw: () => void }[] = spots.map(([x, y], i) => ({
    y,
    draw: () => {
      if (i % 9 === 0) return rock(c, x, y - 3, 4);
      const t = new Canvas(28, 32);
      t.rect(13, 22, 3, 8, wood[2]);
      foliage(t, [{ x: 14, y: 9, r: 6.5 }, { x: 9, y: 16, r: 6.5 }, { x: 19, y: 16, r: 6.5 }], i % 4 === 0 ? gold : i % 4 === 1 ? bush : leaf, i + 3, 0.16);
      t.outline(INK);
      c.ellipse(x + 1, y - 1, 9, 3, "#4c5f28", 0.5);
      c.draw(t, Math.round(x - 14), Math.round(y - 30));
    },
  }));
  for (const p of allPlaces) things.push({
    y: p.y,
    draw: () => {
      const picture = new Canvas(100, 80);
      drawings[p.id](picture, 50, 72);
      picture.outline(INK);
      c.ellipse(p.x + 4, p.y, 34, 6, "#4c5f28", 0.5);
      c.draw(picture, p.x - 50, p.y - 72);
    },
  });
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());
  return c;
}
