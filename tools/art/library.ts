import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { libraryLayout, pond } from "../../src/content/library/layout.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { door, glowingWindow, house, stoneWall } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, flagstone, paleStone, pine, stone, violetRoof, water, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const lawn = ["#4d7a5b", "#5b8a67", "#699873", "#78a77f", "#95bd94"];
const covers = ["#a63d3a", "#3b7f84", "#d09a3a", "#565084", "#5b8a4a", "#93527f"];
const DARK_GLASS = ["#303a4e", "#3c485f", "#4d5b74", "#6f7f96"];

/** A tall window with a round top. */
function archWindow(c: Canvas, cx: number, bottom: number, half: number, h: number, lit: boolean): void {
  const glass = lit ? window : DARK_GLASS;
  const inside = (x: number, y: number, r: number) => y <= bottom && Math.abs(x - cx) <= r && (y >= bottom - h + r || Math.hypot(x - cx, y - (bottom - h + r)) <= r + 0.3);
  for (let y = bottom - h - 5; y <= bottom + 2; y++) for (let x = cx - half - 4; x <= cx + half + 4; x++) {
    if (inside(x, y, half)) c.set(x, y, x === cx || (bottom - y) % 11 === 5 ? (lit ? wood[1] : "#232b3b") : glass[y < bottom - h * 0.6 ? 3 : x < cx ? 2 : 1]);
    else if (inside(x, y, half + 1)) c.set(x, y, INK);
    else if (inside(x, y + (y < bottom - h + half ? 0 : 0), half + 3)) c.set(x, y, paleStone[x < cx ? 4 : 2]);
  }
  c.box(cx - half - 5, bottom + 1, half * 2 + 11, 5, paleStone[4], INK);
}

function openBook(c: Canvas, cx: number, y: number, w: number): void {
  c.polygon([[cx - w, y], [cx, y + 3], [cx + w, y], [cx + w, y + w * 0.8], [cx, y + w * 0.8 + 3], [cx - w, y + w * 0.8]], INK);
  for (const s of [-1, 1]) c.polygon([[cx + s, y + 4], [cx + s * (w - 1), y + 1], [cx + s * (w - 1), y + w * 0.8 - 1], [cx + s, y + w * 0.8 + 1]], s < 0 ? "#fbf6e6" : "#e6dcc2");
  for (let k = 4; k < w * 0.8 - 1; k += 3) for (const s of [-1, 1]) c.line(cx + s * 3, y + k + 2, cx + s * (w - 3), y + k, "#a89a7c");
}

/** "bright" is how many of the four windows are lit, from the left. */
function libraryBuilding(bright: number, doorLit: boolean): Canvas {
  const c = new Canvas(410, 252);
  const cx = 205, base = 246, half = 178, eave = base - 84;
  // Side wings
  c.rect(cx - half, eave, half * 2, 84, (x, y) => (y > base - 9 ? stone[y === base - 9 ? 4 : hash(Math.floor(x / 12), 0, 3) > 0.5 ? 2 : 3] : stoneWall(x, y, y < eave + 9)));
  for (let y = eave - 66; y <= eave + 2; y++) {
    const inset = ((eave - y) / 66) * 30 - 8, row = Math.floor((eave + 2 - y) / 9), k = (eave + 2 - y) % 9;
    for (let x = Math.ceil(cx - half + inset); x <= cx + half - inset; x++) {
      const at = x + (row % 2) * 6, tone = hash(Math.floor(at / 12), row, 21);
      let shade = 2 + (tone > 0.75 ? 1 : tone < 0.2 ? -1 : 0) + (x < cx - 90 ? 1 : 0);
      if (k === 0 || at % 12 === 0) shade = 0; else if (k === 8) shade += 1;
      c.set(x, y, violetRoof[Math.max(0, Math.min(4, shade))]);
    }
  }
  c.box(cx - half + 20, eave - 70, half * 2 - 40, 7, violetRoof[4], INK);
  c.box(cx - half - 6, eave, half * 2 + 12, 6, paleStone[4], INK);
  [-146, -88, 88, 146].forEach((x, i) => archWindow(c, cx + x, base - 24, 11, 44, i < bright));
  for (const x of [-half + 4, -117, 117, half - 5]) c.box(cx + x - 5, eave + 6, 11, 78, (px) => paleStone[px < cx + x - 1 ? 4 : 2], INK);
  // The middle part stands in front
  const front = house({ half: 72, depth: 52, rise: 44, wall: 96, roof: violetRoof, walls: "stone" });
  c.draw(front, cx - Math.floor(front.width / 2), base - (front.height - 6));
  openBook(c, cx, base - 122, 12);
  door(c, cx, base - 6, 30, 58);
  if (doorLit) { c.rect(cx - 4, base - 52, 8, 46, (x) => window[x < cx ? 2 : 1]); c.rect(cx - 5, base - 52, 1, 46, INK); c.rect(cx + 4, base - 52, 1, 46, INK); }
  for (const x of [-52, -29, 29, 52]) {
    c.box(cx + x - 5, base - 88, 10, 82, (px) => paleStone[px < cx + x - 2 ? 4 : px < cx + x + 2 ? 3 : 1], INK);
    c.box(cx + x - 7, base - 92, 14, 6, paleStone[4], INK); c.box(cx + x - 7, base - 10, 14, 6, paleStone[3], INK);
  }
  c.box(cx - 66, base - 5, 132, 6, paleStone[4], INK); c.box(cx - 72, base, 144, 6, paleStone[3], INK);
  c.outline(INK);
  return c;
}

function clock(c: Canvas, cx: number, cy: number, rx: number, r: number): void {
  c.ellipse(cx, cy, rx + 1, r + 1, INK); c.ellipse(cx, cy, rx, r, "#c98524"); c.ellipse(cx, cy, rx * 0.84, r * 0.84, INK); c.ellipse(cx, cy, rx * 0.8, r * 0.8, "#fbf6e6");
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.set(cx + Math.cos(a) * rx * 0.66, cy + Math.sin(a) * r * 0.66, INK); }
  c.line(cx, cy, cx, cy - r * 0.55, INK, 2); c.line(cx, cy, cx + rx * 0.4, cy + r * 0.2, "#a63d3a", 2);
}

function tower(open: boolean, lamp: 0 | 1 | 2): Canvas {
  const c = new Canvas(150, 312);
  const cx = 75, base = 306;
  for (let y = base - 200; y < base; y++) {
    const half = 29 + ((y - base + 200) / 200) * 8;
    for (let x = Math.round(cx - half); x <= cx + half; x++) {
      const wall = stoneWall(x, y, y < base - 190 || x > cx + half * 0.62);
      c.set(x, y, y > base - 9 ? stone[hash(Math.floor(x / 10), 0, 3) > 0.5 ? 2 : 3] : wall);
    }
  }
  for (const [x, y] of [[cx, base - 92], [cx, base - 146]]) archWindow(c, x, y, 5, 20, lamp > 0);
  c.box(cx - 36, base - 72, 72, 5, paleStone[4], INK);
  // Behind the great clock is a door
  if (open) {
    c.ellipse(cx, base - 32, 24, 25, INK); c.ellipse(cx, base - 32, 22, 23, (_, y) => (y > base - 24 ? window[0] : y > base - 40 ? window[1] : window[2]));
    for (let k = 0; k < 4; k++) c.rect(cx - 15 + k * 2, base - 16 - k * 6, 30 - k * 4, 3, k % 2 ? wood[3] : wood[2]);
    clock(c, cx - 33, base - 32, 8, 23);
  } else clock(c, cx, base - 32, 23, 23);
  // The gallery and the great lamp
  c.box(cx - 40, base - 208, 80, 9, paleStone[4], INK);
  for (let x = cx - 38; x < cx + 38; x += 8) c.rect(x, base - 218, 2, 10, violetRoof[1]);
  c.rect(cx - 40, base - 219, 80, 2, violetRoof[3]);
  const glass = lamp ? ["#f0b63c", "#fdf0a8", "#fffbe0"] : DARK_GLASS;
  c.box(cx - 21, base - 254, 42, 46, (x, y) => { const d = Math.hypot(x - cx, y - (base - 236)); return glass[d < 9 ? 2 : d < 17 ? 1 : 0]; }, INK);
  for (const x of [cx - 8, cx + 7]) c.rect(x, base - 254, 1, 46, INK);
  c.polygon([[cx - 29, base - 254], [cx, base - 296], [cx + 29, base - 254]], (x, y) => violetRoof[(base - y) % 8 === 0 ? 0 : x < cx - 4 ? 3 : 2]);
  c.box(cx - 30, base - 257, 60, 5, violetRoof[4], INK); c.rect(cx - 1, base - 302, 2, 8, window[1]); c.ellipse(cx, base - 303, 2.4, 2.4, window[2]);
  c.outline(INK);
  if (lamp) for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + lamp * 0.31, near = 34, far = near + (k % 2 ? 9 : 16);
    if (Math.abs(Math.sin(a)) > 0.86) continue;
    c.line(cx + Math.cos(a) * near, base - 236 + Math.sin(a) * near * 0.8, cx + Math.cos(a) * far, base - 236 + Math.sin(a) * far * 0.8, k % 2 ? "#f9d768" : "#fdf0a8", 2);
  }
  return c;
}

function readingHouse(lit: boolean): Canvas {
  const c = house({ half: 62, depth: 56, rise: 42, wall: 44, roof: violetRoof, walls: "stone", chimney: 36 });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  for (const x of [-40, 40]) glowingWindow(c, cx + x - 8, base - 33, 16, 14, true, lit);
  door(c, cx, base, 20, 32);
  openBook(c, cx, base - 66, 9);
  c.outline(INK);
  return c;
}

function fountain(frame: 0 | 1 | 2 | 3): Canvas {
  const c = new Canvas(112, 86);
  const cx = 56;
  c.ellipse(cx, 66, 53, 18, INK); c.ellipse(cx, 66, 52, 17, stone[1]); c.ellipse(cx, 62, 52, 17, INK);
  c.ellipse(cx, 62, 51, 16, (x) => paleStone[x < 34 ? 4 : x < 80 ? 3 : 2]); c.ellipse(cx, 62, 43, 12, INK);
  c.ellipse(cx, 63, 42, 11, (x, y) => {
    if (!frame) return hash(x >> 2, y >> 1, 4) > 0.85 ? "#8a7a55" : y < 57 ? stone[0] : stone[1];
    const ring = Math.hypot((x - cx) / 42, (y - 63) / 11) * 5 - frame / 3;
    return ring - Math.floor(ring) < 0.2 ? water[5] : water[ring > 3 ? 3 : 4];
  });
  if (!frame) for (const [x, y] of [[30, 64], [44, 69], [78, 66], [68, 60]]) { c.rect(x, y, 3, 2, "#b9792a"); c.set(x + 3, y - 1, "#d8a83c"); }
  c.box(cx - 5, 28, 11, 36, (x) => paleStone[x < cx - 1 ? 4 : 2], INK);
  c.ellipse(cx, 30, 21, 6.5, INK); c.ellipse(cx, 29, 20, 5.5, paleStone[3]); c.ellipse(cx, 28, 16, 3.6, frame ? water[4] : stone[1]);
  c.box(cx - 3, 14, 7, 14, paleStone[3], INK); c.ellipse(cx, 13, 4.5, 4, INK); c.ellipse(cx, 13, 3.5, 3, paleStone[4]);
  c.outline(INK);
  if (frame) {
    for (const s of [-1, 1]) for (const [reach, top, end] of [[14, 3, 27], [30, 25, 60]] as const) for (let t = 0; t <= 1; t += 0.03) {
      const start = reach === 14 ? 0 : 17, x = cx + s * (start + (reach - start) * t), y = top + (end - top) * t * t + (reach === 14 ? 4 * (1 - t) : 4);
      if ((Math.floor(t * 12) + frame) % 3 !== 0) { c.set(x, y, "#e8f6f5"); c.set(x + s, y, water[5]); }
    }
    c.rect(cx - 1, 2 + (frame % 2), 3, 8, water[5]);
    for (const s of [-1, 1]) c.rect(cx + s * (29 + frame) - 1, 64, 3, 1, "#f4fbfa");
  }
  return c;
}

function lostBox(open: boolean): Canvas {
  const c = new Canvas(64, 58);
  const y = 30;
  if (open) {
    c.box(8, y - 16, 46, 14, wood[2], INK); c.rect(10, y - 14, 42, 2, wood[4]);
    c.line(18, y + 2, 12, y - 18, "#3b7f84", 5); c.line(12, y - 18, 10, y - 24, wood[1], 2); // umbrella
    c.ellipse(44, y - 6, 11, 4, INK); c.ellipse(44, y - 6, 10, 3, "#e0bb83"); c.ellipse(44, y - 9, 6, 5, "#e0bb83"); c.rect(38, y - 8, 12, 2, "#a63d3a"); // hat
    c.rect(26, y - 9, 6, 12, "#c8432e"); // scarf
  } else { c.box(5, y - 9, 52, 11, (_, py) => wood[py < y - 5 ? 5 : 4], INK); }
  c.box(7, y, 48, 24, (x) => (x % 10 === 0 ? wood[1] : wood[3]), INK);
  c.rect(8, y + 5, 46, 2, stone[2]); c.rect(8, y + 18, 46, 2, stone[2]);
  c.box(25, y + 5, 12, 14, "#fbf6e6", INK);
  c.rows(28, y + 8, [".XXX..", "X...X.", "...X..", "..X...", "......", "..X..."], { X: "#a63d3a" });
  c.outline(INK);
  return c;
}

const uprightBook = (c: Canvas, x: number, bottom: number, w: number, h: number, color: string) => { c.box(x, bottom - h, w, h, color, INK); c.rect(x + 1, bottom - h + 3, w - 2, 1, window[2]); };
const lyingBook = (c: Canvas, x: number, y: number, w: number, color: string) => { c.box(x, y, w, 6, color, INK); c.rect(x + 2, y + 2, w - 3, 2, "#f1e6cb"); };

/** The big house book on its table, closed or open. */
function houseBook(open: boolean): Canvas {
  const c = new Canvas(84, 74), cx = 42, base = 68;
  for (const x of [cx - 22, cx + 17]) c.box(x, base - 24, 6, 24, wood[2], INK);
  c.box(cx - 28, base - 14, 57, 5, wood[3], INK); c.box(cx - 32, base - 30, 65, 8, wood[4], INK); c.rect(cx - 31, base - 29, 63, 2, wood[5]);
  if (open) {
    for (const s of [-1, 1]) {
      c.polygon([[cx, base - 36], [cx + s * 29, base - 41], [cx + s * 29, base - 30], [cx, base - 28]], covers[0]);
      c.polygon([[cx, base - 55], [cx + s * 12, base - 60], [cx + s * 27, base - 57], [cx + s * 27, base - 34], [cx + s * 12, base - 37], [cx, base - 32]], INK);
      c.polygon([[cx, base - 54], [cx + s * 12, base - 59], [cx + s * 26, base - 56], [cx + s * 26, base - 35], [cx + s * 12, base - 38], [cx, base - 33]], s < 0 ? "#fffaf0" : "#f1e6cb");
      for (let i = 0; i < 4; i++) c.line(cx + s * 5, base - 52 + i * 5, cx + s * 22, base - 53 + i * 5, "#9a8a78");
    }
    c.line(cx, base - 54, cx, base - 33, INK); c.rect(cx + 15, base - 36, 4, 12, "#d9404c");
  } else {
    c.box(cx - 24, base - 46, 49, 17, INK, INK); c.rect(cx - 21, base - 42, 45, 9, (_, y) => (y % 2 ? "#f1e6cb" : "#d8d0bd")); c.rect(cx - 23, base - 46, 47, 4, covers[0]); c.rect(cx - 23, base - 33, 47, 3, covers[0]); c.rect(cx - 23, base - 45, 3, 14, "#7a2a2a");
    c.box(cx - 5, base - 48, 11, 5, window[1], INK); c.rect(cx + 9, base - 32, 4, 8, "#d9404c");
  }
  c.outline(INK);
  return c;
}

function bookCart(tidy: boolean): Canvas {
  const c = new Canvas(82, 62);
  if (tidy) for (let i = 0; i < 9; i++) uprightBook(c, 12 + i * 6, 34, 7, 15 + Math.floor(hash(i, 2) * 6), covers[i % 6]);
  else {
    lyingBook(c, 14, 28, 24, covers[0]); lyingBook(c, 38, 28, 22, covers[2]); lyingBook(c, 20, 22, 22, covers[1]); lyingBook(c, 27, 16, 20, covers[3]);
    c.polygon([[48, 27], [54, 12], [62, 15], [56, 29]], INK); c.polygon([[49, 26], [55, 14], [60, 16], [55, 27]], covers[5]);
  }
  c.box(8, 34, 62, 6, wood[5], INK); c.box(8, 40, 62, 8, wood[3], INK);
  c.line(70, 38, 78, 22, wood[2], 3);
  for (const x of [18, 58]) { c.ellipse(x, 52, 6.5, 6.5, INK); c.ellipse(x, 52, 5.5, 5.5, wood[2]); c.ellipse(x, 52, 3, 3, wood[4]); }
  c.outline(INK);
  return c;
}

function bookPile(): Canvas {
  const c = new Canvas(48, 34);
  lyingBook(c, 4, 25, 22, covers[1]); lyingBook(c, 6, 19, 20, covers[0]); lyingBook(c, 3, 13, 21, covers[4]);
  lyingBook(c, 27, 26, 17, covers[2]); openBook(c, 35, 14, 8);
  c.outline(INK);
  return c;
}

function bookStand(lit: boolean): Canvas {
  const c = new Canvas(80, 78);
  const cx = 40;
  c.box(cx - 17, 66, 34, 8, paleStone[3], INK); c.box(cx - 12, 60, 24, 7, paleStone[4], INK);
  c.box(cx - 7, 36, 14, 25, (x) => paleStone[x < cx - 2 ? 4 : 2], INK);
  c.box(cx - 20, 32, 40, 6, wood[3], INK);
  openBook(c, cx, 14, 21);
  c.outline(INK);
  if (lit) {
    c.rect(cx - 13, 22, 9, 1, "#f0b63c"); c.ellipse(cx + 10, 23, 4, 4, "#f0b63c"); c.ellipse(cx + 10, 23, 2.4, 2.4, "#fdf0a8");
    for (const [x, y] of [[cx - 24, 9], [cx - 9, 3], [cx + 8, 6], [cx + 25, 11], [cx - 29, 24], [cx + 30, 26]]) { c.set(x, y - 1, "#fdf0a8"); c.set(x - 1, y, "#fdf0a8"); c.set(x, y, "#fffbe0"); c.set(x + 1, y, "#fdf0a8"); c.set(x, y + 1, "#fdf0a8"); }
  }
  return c;
}

function owl(): Canvas {
  const c = new Canvas(32, 62);
  c.box(5, 40, 22, 6, paleStone[4], INK); c.box(8, 45, 16, 11, (x) => paleStone[x < 14 ? 3 : 2], INK); c.box(4, 55, 24, 6, paleStone[3], INK);
  c.ellipse(16, 27, 9, 13, (x, y) => stone[x < 13 ? 4 : hash(x >> 1, y >> 1, 3) > 0.6 ? 2 : 3]);
  c.polygon([[7, 19], [8, 9], [13, 15]], stone[3]); c.polygon([[25, 19], [24, 9], [19, 15]], stone[2]);
  for (const x of [12, 20]) { c.ellipse(x, 19, 3.6, 3.6, stone[4]); c.ellipse(x, 19, 1.6, 1.6, INK); }
  c.polygon([[14, 22], [18, 22], [16, 26]], window[1]);
  c.outline(INK);
  return c;
}

function hedge(): Canvas {
  const c = new Canvas(86, 36);
  foliage(c, [14, 28, 43, 58, 72].map((x, i) => ({ x, y: 14 + (i % 2), r: 12 })), pine, 41, 0.12);
  c.rect(3, 14, 80, 18, (x, y) => { const n = hash(x >> 1, y >> 1, 5) * 0.6 + (32 - y) / 40; return pine[n > 0.75 ? 3 : n > 0.4 ? 2 : 1]; });
  c.outline(INK);
  return c;
}

function lavender(): Canvas {
  const c = new Canvas(54, 34);
  const next = random(19);
  for (let i = 0; i < 34; i++) {
    const x = 5 + next() * 44, y = 17 + next() * 13, h = 9 + next() * 6;
    c.line(x, y, x + (next() - 0.5) * 3, y - h * 0.5, pine[2 + Math.floor(next() * 2)]);
    for (let k = 0; k < h * 0.55; k++) { const shade = ["#6f5fae", "#8f7fd0", "#b3a6e8"][Math.floor(next() * 3)]; c.set(x + (k % 2), y - h * 0.45 - k, shade); c.set(x + 1 - (k % 2), y - h * 0.45 - k, shade); }
  }
  return c;
}

function cypress(): Canvas {
  const c = new Canvas(48, 126);
  c.rect(21, 108, 6, 16, wood[2]);
  foliage(c, [[24, 12, 6], [24, 24, 9], [24, 38, 12], [24, 54, 14], [24, 70, 16], [24, 86, 17], [24, 100, 15]].map(([x, y, r]) => ({ x, y, r })), pine, 73, 0.11);
  c.outline(INK);
  return c;
}

function stoneLamp(): Canvas {
  const c = new Canvas(24, 56);
  c.box(5, 48, 14, 7, paleStone[3], INK); c.box(9, 24, 6, 25, (x) => paleStone[x < 12 ? 4 : 2], INK);
  c.box(5, 9, 14, 16, (x, y) => window[y < 14 ? 3 : x < 12 ? 2 : 1], INK); c.rect(12, 10, 1, 14, INK);
  c.polygon([[2, 9], [12, 1], [22, 9]], violetRoof[2]); c.rect(3, 8, 18, 2, violetRoof[1]);
  c.outline(INK);
  return c;
}

export function libraryGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT);
  const next = random(12);
  // A paved square in front of the library and the tower
  const squares = [[640, 452, 168, 32], [1000, 440, 78, 26], [540, 644, 84, 32], [1206, 352, 56, 22]];
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const n = noise(x / 90, y / 46, 31) * 0.62 + noise(x / 26, y / 15, 32) * 0.26 + noise(x / 5, y / 3, 33) * 0.12;
    c.set(x, y, n < 0.4 ? lawn[1] : n > 0.66 ? lawn[3] : lawn[2]);
    const d = Math.max(...squares.map(([px, py, rx, ry]) => 1 - Math.hypot((x - px) / rx, (y - py) / ry)));
    if (d < 0) continue;
    const row = Math.floor(y / 8), at = x + (row % 2) * 7, tone = hash(Math.floor(at / 14), row, 6);
    c.set(x, y, d < 0.035 ? flagstone[0] : y % 8 === 0 || at % 14 === 0 ? flagstone[1] : y % 8 === 1 ? flagstone[4] : flagstone[tone > 0.8 ? 4 : tone < 0.2 ? 2 : 3]);
  }
  const free = (x: number, y: number) => Math.hypot((x - pond.x) / (pond.rx + 12), (y - pond.y) / (pond.ry + 10)) > 1 && squares.every(([px, py, rx, ry]) => Math.hypot((x - px) / (rx + 5), (y - py) / (ry + 5)) > 1);
  for (let i = 0; i < 1500; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? lawn[0] : lawn[4];
    if (free(x, y)) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); }
  }
  for (let i = 0; i < 40; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, petal = ["#f3ecff", "#b3a6e8", "#fadcea"][Math.floor(next() * 3)];
    for (let k = 0; k < 5; k++) { const fx = x + (next() - 0.5) * 28, fy = y + (next() - 0.5) * 15; if (free(fx, fy)) flower(c, fx, fy, petal); }
  }
  for (const tree of libraryLayout.objects.filter((o) => o.image === "tree-blossom")) for (let i = 0; i < 60; i++) {
    const x = tree.x + (next() + next() - 1) * 76, y = tree.y + (next() + next() - 1) * 32;
    c.set(x, y, "#f6cfe2"); if (next() < 0.5) c.set(x + 1, y, "#d892bb");
  }

  // The pond, with lily pads
  for (let y = pond.y - pond.ry - 10; y < pond.y + pond.ry + 10; y++) for (let x = pond.x - pond.rx - 10; x < pond.x + pond.rx + 10; x++) {
    const d = 1 + (noise(x / 16, y / 10, 7) - 0.5) * 0.16 - Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry);
    if (d < 0) continue;
    c.set(x, y, d < 0.035 ? "#4c5a48" : d < 0.07 ? stone[2] : d < 0.1 ? water[5] : d < 0.22 ? water[4] : noise(x / 22, y / 7, 8) > 0.55 ? water[3] : water[2]);
  }
  for (const [x, y] of [[902, 660], [922, 688], [1036, 650], [1052, 682], [1010, 700]]) { c.ellipse(x, y, 9, 4.4, pine[1]); c.ellipse(x, y - 1, 8, 3.6, "#6f9a55"); c.line(x, y - 1, x + 7, y - 3, water[2]); if (x % 3 === 0) flower(c, x - 2, y - 3, "#fadcea"); }
  for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2 + next() * 0.1; if (next() < 0.75) rock(c, pond.x + Math.cos(a) * (pond.rx + 1), pond.y + Math.sin(a) * (pond.ry + 1), 4 + Math.floor(next() * 5)); }

  drawPath(c, smoothPath(libraryLayout.exitPath), 51, flagstone);
  drawPath(c, mainPath(libraryLayout), 52, flagstone);
  for (const [x, y, r] of [[470, 560, 6], [318, 660, 5], [1066, 560, 7], [770, 600, 5], [1000, 250, 6], [60, 760, 7]]) rock(c, x, y, r);
  castShadows(c, libraryLayout);
  return c;
}

export const libraryImages = (): Record<string, Canvas> => ({
  library: grounded(libraryBuilding(0, false), 186, 10),
  "library-half": grounded(libraryBuilding(2, false), 186, 10),
  "library-lit": grounded(libraryBuilding(4, true), 186, 10),
  tower: grounded(tower(false, 0), 46, 8),
  "tower-open": grounded(tower(true, 0), 46, 8),
  "tower-lit-1": grounded(tower(true, 1), 46, 8),
  "tower-lit-2": grounded(tower(true, 2), 46, 8),
  "reading-house": grounded(readingHouse(false), 70, 9),
  "reading-house-lit": grounded(readingHouse(true), 70, 9),
  fountain: fountain(0), "fountain-1": fountain(1), "fountain-2": fountain(2), "fountain-3": fountain(3),
  "lost-box": grounded(lostBox(false), 28, 4),
  "lost-box-open": grounded(lostBox(true), 28, 4),
  "house-book": grounded(houseBook(false), 30, 5),
  "house-book-open": grounded(houseBook(true), 30, 5),
  "book-cart": grounded(bookCart(false), 38, 5),
  "book-cart-tidy": grounded(bookCart(true), 38, 5),
  "book-pile": bookPile(),
  "book-stand": grounded(bookStand(false), 22, 5),
  "book-stand-lit": grounded(bookStand(true), 22, 5),
  owl: owl(), hedge: hedge(), lavender: lavender(), cypress: cypress(), "stone-lamp": stoneLamp(),
});
