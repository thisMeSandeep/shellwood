import { harbourLayout, seaDepth } from "../../src/content/harbour/layout.ts";
import { MAP_HEIGHT, MAP_WIDTH } from "../../src/content/placeTypes.ts";
import { mainPath } from "../../src/map/directories.ts";
import { smoothPath } from "../../src/map/path.ts";
import { castShadows, drawPath } from "./background.ts";
import { door, stoneWall } from "./buildings.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { flower, foliage, rock } from "./nature.ts";
import { INK, bush, gold, orangeRoof, paleStone, plaster, slateRoof, stone, tealRoof, window, wood } from "./palette.ts";
import { grounded } from "./workshop.ts";

const meadow = ["#6d8f4a", "#7da153", "#8fb15e", "#a3c06c", "#bcd284"];
const sand = ["#c9a468", "#dcbc80", "#ead09a", "#f4e1b6"];
const sea = ["#1f5f7e", "#28718e", "#33859c", "#4a9dab", "#79c0bf", "#e2f4ec"];
const RED = "#d9404c", DARK_RED = "#a42c3a", CREAM = "#fbf3df", SHADE = "#dccfae", NAVY = "#2c4a6e", GREEN = "#7ed957", BEAM = "#fff3b8";
const DARK = ["#2b3344", "#38435a", "#4a5670"];
const steel = ["#47525c", "#65737e", "#8796a0", "#abb8bf", "#d3dcdf"];

const digits: Record<string, string[]> = {
  "1": ["010", "110", "010", "010", "010", "010", "111"], "0": ["111", "101", "101", "101", "101", "101", "111"],
  "5": ["111", "100", "100", "111", "001", "001", "111"], ".": ["0", "0", "0", "0", "0", "0", "1"],
};
function writeNumber(c: Canvas, x: number, y: number, text: string, color: string): void {
  for (const letter of text) { digits[letter].forEach((row, j) => [...row].forEach((on, i) => { if (on === "1") c.rect(x + i * 2, y + j * 2, 2, 2, color); })); x += digits[letter][0].length * 2 + 3; }
}

/** A window that is dark or lit, with a pale frame. */
function pane(c: Canvas, x: number, y: number, w: number, h: number, on: boolean): void {
  c.box(x - 2, y - 2, w + 4, h + 4, CREAM, INK);
  c.rect(x, y, w, h, (px, py) => (on ? window[py < y + h * 0.35 ? 3 : px < x + w / 2 ? 2 : 1] : DARK[py < y + 3 ? 2 : 1]));
  c.rect(x + Math.floor(w / 2), y, 1, h, INK); c.rect(x, y + Math.floor(h / 2), w, 1, INK);
}

function flag(c: Canvas, x: number, y: number, color: string, wave: number, size = 14): void {
  c.rect(x, y, 2, size + 8, wood[1]);
  for (let i = 0; i < size; i++) c.rect(x + 2 + i, y + 1 + Math.round(Math.sin(i / 2.6 + wave * 2.1) * 1.3), 1, Math.max(3, 9 - i * 0.25), i % 5 === 4 ? CREAM : color);
}

function lantern(c: Canvas, x: number, y: number, on: boolean): void {
  c.box(x - 4, y - 5, 9, 11, on ? window[2] : DARK[1], INK); if (on) c.rect(x - 1, y - 2, 3, 5, window[3]);
  c.polygon([[x - 6, y - 5], [x, y - 10], [x + 6, y - 5]], tealRoof[1]);
}

/** state 0: an empty sign. 1 and 2: the address of the harbour, with lights and flags. */
function harbourGate(state: number): Canvas {
  const c = new Canvas(176, 146), cx = 88, base = 140, on = state > 0;
  for (const s of [-1, 1]) {
    const x = cx + s * 58;
    c.box(x - 13, base - 74, 27, 74, (px, py) => stoneWall(px, py, px > x + 5), INK);
    c.box(x - 16, base - 8, 33, 8, stone[3], INK); c.box(x - 16, base - 80, 33, 8, paleStone[4], INK);
    lantern(c, x, base - 56, on);
  }
  // Two chains hold the board
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.rect(cx + s * 34, base - 110 + i * 3, 2, 2, steel[i % 2 ? 1 : 3]);
  c.box(cx - 76, base - 114, 153, 9, (_, y) => wood[y < base - 111 ? 5 : 3], INK);
  for (const s of [-1, 1]) c.box(cx + s * 58 - 5, base - 106, 11, 27, (x) => wood[x < cx + s * 58 ? 4 : 2], INK);
  c.box(cx - 44, base - 100, 89, 30, (_, y) => (on ? NAVY : wood[(y - base) % 7 === 0 ? 2 : 4]), INK);
  c.box(cx - 42, base - 98, 85, 26, (_, y) => (on ? NAVY : wood[(y - base) % 7 === 0 ? 2 : 3]), on ? gold[4] : wood[2]);
  if (on) writeNumber(c, cx - 34, base - 92, "10.0.0.5", CREAM);
  else { c.line(cx - 30, base - 80, cx - 20, base - 92, wood[2]); c.line(cx + 12, base - 78, cx + 26, base - 82, wood[2]); }
  // A golden anchor on top
  c.ellipse(cx, base - 131, 4, 4, INK); c.ellipse(cx, base - 131, 3, 3, gold[4]); c.ellipse(cx, base - 131, 1.2, 1.2, INK);
  c.box(cx - 1, base - 128, 4, 14, gold[4], gold[2]); c.rect(cx - 6, base - 126, 13, 2, gold[4]);
  for (const s of [-1, 1]) { c.line(cx, base - 115, cx + s * 9, base - 120, gold[3], 3); c.rect(cx + s * 9 - 1, base - 124, 3, 4, gold[4]); }
  if (on) for (const s of [-1, 1]) flag(c, cx + s * 70 - (s < 0 ? 0 : 2), base - 136, s < 0 ? RED : tealRoof[3], state + s, 11);
  c.outline(INK);
  return c;
}

/** state 0: nobody listens. 1 to 3: signals go over the sea. */
function signalTower(state: number): Canvas {
  const c = new Canvas(132, 186), cx = 66, base = 180, on = state > 0, top = base - 126;
  const half = (y: number) => 6 + ((y - top) / 126) * 20;
  for (let k = 0; k < 6; k++) {
    const y1 = top + k * 21, y2 = y1 + 21;
    c.line(cx - half(y1), y1, cx + half(y2), y2, steel[1], 2); c.line(cx + half(y1), y1, cx - half(y2), y2, steel[1], 2); c.line(cx - half(y1), y1, cx + half(y1), y1, steel[2], 2);
  }
  for (const s of [-1, 1]) { c.line(cx + s * half(top), top, cx + s * half(base), base - 1, INK, 5); c.line(cx + s * half(top), top, cx + s * half(base), base - 1, s < 0 ? RED : DARK_RED, 3); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) c.line(cx + s * half(top + 12 + k * 42), top + 12 + k * 42, cx + s * half(top + 28 + k * 42), top + 28 + k * 42, CREAM, 3);
  // A small hut at its foot
  c.box(cx - 22, base - 36, 45, 36, (x, y) => ((y - base) % 6 === 0 ? tealRoof[1] : x > cx + 12 ? tealRoof[2] : tealRoof[3]), INK);
  c.polygon([[cx - 28, base - 34], [cx - 19, base - 48], [cx + 20, base - 48], [cx + 29, base - 34]], (_, y) => slateRoof[(base - y) % 5 === 0 ? 1 : 3]);
  door(c, cx - 9, base, 12, 21); pane(c, cx + 7, base - 25, 10, 10, on);
  // The dish and the lamp on top
  c.box(cx - 10, top - 5, 21, 6, steel[3], INK); c.line(cx, top - 5, cx, top - 30, INK, 4); c.line(cx, top - 5, cx, top - 30, steel[3], 2);
  c.ellipse(cx + 10, top - 13, 11, 13, INK); c.ellipse(cx + 10, top - 13, 10, 12, steel[3]); c.ellipse(cx + 13, top - 13, 7, 10, steel[4]); c.line(cx + 12, top - 13, cx + 22, top - 13, INK, 2); c.ellipse(cx + 22, top - 13, 2.5, 2.5, on ? GREEN : steel[0]);
  c.ellipse(cx, top - 32, 4, 4, on ? (state % 2 ? "#ff8a7a" : RED) : "#6a4a4a");
  c.outline(INK);
  if (on) for (let r = 0; r < state; r++) for (const s of [-1, 1]) for (let k = -7; k <= 7; k++) { const a = k * 0.085; c.rect(cx + s * Math.cos(a) * (26 + r * 13), top - 20 + Math.sin(a) * (26 + r * 13), 2, 2, "#eafcfb"); }
  return c;
}

/** state 0: the sign shows a storm. 1 and 2: it shows the sun. */
function weatherHouse(state: number): Canvas {
  const c = new Canvas(160, 158), cx = 70, base = 152, on = state > 0;
  c.box(cx + 46, base - 118, 12, 60, (x, y) => stoneWall(x, y, x > cx + 52), INK);
  c.box(cx - 50, base - 58, 101, 58, (x, y) => (y > base - 9 ? stoneWall(x, y) : (y - base) % 7 === 0 ? SHADE : x > cx + 34 ? plaster[2] : CREAM), INK);
  c.polygon([[cx - 60, base - 56], [cx - 42, base - 92], [cx + 43, base - 92], [cx + 61, base - 56]], (x, y) => { const row = Math.floor((base - y) / 7); return (base - y) % 7 === 0 ? orangeRoof[0] : (x + (row % 2) * 6) % 12 === 0 ? orangeRoof[1] : orangeRoof[y < base - 84 ? 4 : x > cx + 26 ? 2 : 3]; });
  c.box(cx - 61, base - 59, 123, 5, CREAM, INK);
  door(c, cx - 30, base, 17, 32); pane(c, cx + 26, base - 40, 15, 18, on);
  // The big weather sign on the roof and wall
  c.box(cx - 17, base - 86, 39, 46, wood[4], INK); c.box(cx - 13, base - 82, 31, 38, on ? "#8fd3ee" : "#5a6478", INK);
  const x = cx + 2, y = base - 63;
  if (on) {
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + state * 0.39; c.line(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 13, y + Math.sin(a) * 13, gold[4], 2); }
    c.ellipse(x, y, 7.5, 7.5, gold[2]); c.ellipse(x, y, 6.5, 6.5, window[2]); c.ellipse(x - 2, y - 2, 2.5, 2.5, window[3]);
  } else {
    for (const [dx, dy, r] of [[-6, -3, 6], [1, -7, 7], [7, -2, 6]]) c.ellipse(x + dx, y + dy, r, r * 0.8, "#cfd6de"); c.rect(x - 9, y - 2, 19, 4, "#aab4c0");
    c.polygon([[x + 1, y + 3], [x - 4, y + 10], [x, y + 10], [x - 3, y + 17], [x + 6, y + 8], [x + 2, y + 8], [x + 5, y + 3]], window[1]);
    for (const dx of [-9, 9]) c.line(x + dx, y + 5, x + dx - 2, y + 10, "#8fd3ee", 2);
  }
  // Wind vane: a red and white wind sock
  const px = cx - 38; c.rect(px, base - 132, 3, 42, steel[1]); c.ellipse(px + 1, base - 133, 2, 2, gold[4]);
  for (let i = 0; i < 26; i++) { const drop = on ? i * 0.75 + Math.sin(i / 5 + state * 2) : Math.sin(i / 4) * 2 - i * 0.12; c.rect(px + 3 + i, base - 130 + drop, 1, Math.max(4, 11 - i * 0.27), Math.floor(i / 6) % 2 ? CREAM : RED); }
  // A rain meter and a barrel
  c.box(cx + 58, base - 26, 13, 26, "#bfe3ea", INK); c.rect(cx + 60, base - (on ? 7 : 20), 9, on ? 6 : 19, "#4a9dab");
  c.outline(INK);
  return c;
}

/** turn: where the beam points, from 0 to 7. null: the lamp is dark. */
function lighthouse(turn: number | null): Canvas {
  const c = new Canvas(340, 292), cx = 170, base = 286, on = turn !== null, light = base - 222;
  if (turn !== null) {
    // Two beams, on opposite sides. They look short when they point to the player
    const a = (turn / 8) * Math.PI;
    for (const s of [-1, 1]) {
      const dx = Math.cos(a) * s, reach = Math.abs(dx) * 162;
      for (let i = 0; i < reach; i++) { const wide = 3 + i * 0.17; for (let y = -wide; y <= wide; y++) c.set(cx + Math.sign(dx) * i, light + y + i * 0.05, BEAM, 0.62 * (1 - i / 175) * (1 - Math.abs(y) / wide / 1.6)); }
    }
    for (let r = 22; r > 6; r -= 4) c.ellipse(cx, light, r + Math.sin(a) * 5, r + Math.sin(a) * 5, BEAM, 0.16);
  }
  const t = new Canvas(340, 292), half = (y: number) => 17 + ((y - (base - 204)) / 204) * 15;
  t.ellipse(cx, base - 4, 47, 8, stone[2]); t.ellipse(cx, base - 8, 44, 7, stone[4]);
  for (let y = base - 204; y < base - 6; y++) for (let x = Math.round(cx - half(y)); x <= cx + half(y); x++) {
    const u = (x - cx) / half(y), stripe = Math.floor((base - y + (1 - u * u) * -5 + 5) / 34) % 2;
    t.set(x, y, stripe ? (u < -0.45 ? "#ee6a62" : u < 0.4 ? RED : DARK_RED) : u < -0.45 ? "#ffffff" : u < 0.4 ? CREAM : SHADE);
  }
  for (const [x, y] of [[-6, 158], [5, 112], [-8, 70]]) { t.box(cx + x - 1, base - y - 1, 9, 14, INK, INK); t.rect(cx + x, base - y, 7, 12, (px) => (on ? window[px < cx + x + 4 ? 3 : 1] : DARK[1])); }
  door(t, cx, base - 6, 18, 29);
  // The gallery, the lamp room and the roof
  t.box(cx - 25, base - 210, 51, 8, steel[3], INK); for (let x = cx - 24; x <= cx + 24; x += 6) t.rect(x, base - 221, 1, 11, INK); t.rect(cx - 25, base - 222, 51, 2, INK);
  t.box(cx - 14, base - 236, 29, 27, (x, y) => (on ? (Math.hypot(x - cx, y - light) < 7 ? "#ffffff" : window[Math.hypot(x - cx, y - light) < 11 ? 3 : 2]) : DARK[x < cx - 4 ? 2 : 1]), INK);
  for (const x of [cx - 6, cx + 6]) t.rect(x, base - 236, 1, 27, INK);
  for (let y = base - 256; y <= base - 236; y++) { const w = Math.sqrt(1 - ((base - 236 - y) / 21) ** 2) * 19; t.rect(cx - w, y, w * 2 + 1, 1, (x) => tealRoof[x < cx - w * 0.4 ? 4 : x < cx + w * 0.4 ? 3 : 1]); }
  t.box(cx - 19, base - 238, 39, 4, tealRoof[1], INK); t.line(cx, base - 257, cx, base - 268, INK, 2); t.ellipse(cx, base - 269, 2.6, 2.6, gold[4]);
  // Steps and a lifebuoy
  t.box(cx - 13, base - 7, 27, 6, stone[4], INK); t.ellipse(cx + 21, base - 25, 7, 7, INK); t.ellipse(cx + 21, base - 25, 6, 6, (x, y) => ((x > cx + 21) === (y > base - 25) ? RED : CREAM)); t.ellipse(cx + 21, base - 25, 2.6, 2.6, DARK_RED);
  t.outline(INK);
  c.draw(t, 0, 0);
  return c;
}

function box(c: Canvas, x: number, y: number, w: number, h: number, color = wood[4]): void {
  c.box(x, y, w, h, color, INK); c.line(x + 2, y + 2, x + w - 3, y + h - 3, wood[2]); c.rect(x + 1, y + 1, w - 2, 2, wood[5]);
}

/** White foam where something meets the water. */
function foam(c: Canvas, cx: number, y: number, half: number, step: number): void {
  for (let x = -half; x <= half; x++) if (hash((x + step * 5) >> 2, 3, 41) > 0.3) c.rect(cx + x, y + Math.sin(x / 7 + step * 2) * 1.2, 1, 2, "#e2f4ec");
}

/** The ship moves up and down a little: bob is 0 or 1. */
function cargoShip(full: boolean, bob: number): Canvas {
  const c = new Canvas(300, 208), cx = 150, water = 196, deck = water - 40 + bob;
  // The hull
  for (let y = deck; y < water; y++) { const t = (y - deck) / (water - deck), x1 = cx - 132 + t * 26, x2 = cx + 122 - t * 12; c.rect(x1, y, x2 - x1, 1, (x) => (y > water - 9 ? DARK_RED : t < 0.14 ? CREAM : x < x1 + 30 ? "#3f6590" : x > x2 - 40 ? "#223a58" : NAVY)); }
  c.polygon([[cx - 142, deck - 9], [cx - 98, deck], [cx - 124, deck + 3]], CREAM);
  for (let i = 0; i < 5; i++) { c.ellipse(cx - 58 + i * 26, deck + 17, 4, 4, INK); c.ellipse(cx - 58 + i * 26, deck + 17, 3, 3, full ? window[2] : DARK[2]); }
  c.ellipse(cx - 102, deck + 14, 2, 2, INK); c.line(cx - 102, deck + 16, cx - 102, water - 2, steel[1], 2); // the anchor chain
  for (let x = cx - 118; x < cx + 30; x += 9) c.rect(x, deck - 8, 1, 8, INK); c.rect(cx - 120, deck - 9, 152, 1, INK);
  // Cabin and chimney
  c.box(cx + 38, deck - 38, 70, 38, (x, y) => (y > deck - 5 ? SHADE : x > cx + 92 ? SHADE : CREAM), INK); c.box(cx + 46, deck - 62, 48, 25, (x) => (x > cx + 82 ? SHADE : CREAM), INK);
  c.box(cx + 40, deck - 66, 60, 5, RED, INK); for (let i = 0; i < 3; i++) { pane(c, cx + 51 + i * 14, deck - 55, 9, 11, full); pane(c, cx + 47 + i * 21, deck - 26, 9, 10, full); }
  c.box(cx + 62, deck - 98, 20, 33, (x) => (x < cx + 68 ? "#ee6a62" : x < cx + 76 ? RED : DARK_RED), INK); c.rect(cx + 63, deck - 88, 18, 6, CREAM); c.rect(cx + 61, deck - 99, 22, 4, INK);
  // Mast with a loading arm
  c.box(cx - 34, deck - 104, 6, 104, (x) => wood[x < cx - 31 ? 5 : 3], INK); c.line(cx - 31, deck - 20, cx - 92, deck - 84, INK, 5); c.line(cx - 31, deck - 20, cx - 92, deck - 84, gold[3], 3);
  c.line(cx - 31, deck - 100, cx - 92, deck - 84, "#5a4a3a"); c.line(cx - 31, deck - 98, cx + 44, deck - 66, "#5a4a3a"); c.line(cx - 31, deck - 100, cx - 130, deck - 10, "#5a4a3a");
  flag(c, cx - 32, deck - 118, full ? "#3f9d5a" : "#8c8c8c", bob, 14);
  if (full) {
    for (const [x, y, w, h, color] of [[-92, 19, 26, 19, wood[4]], [-64, 19, 22, 19, "#c98f56"], [-20, 19, 24, 19, wood[4]], [6, 17, 20, 17, "#c98f56"], [-84, 36, 22, 17, "#d7a164"], [-14, 35, 22, 16, "#d7a164"]] as const) box(c, cx + x, deck - y, w, h, color);
    for (let i = 0; i < 4; i++) c.ellipse(cx - 78 + i * 4, deck - 37 + (i % 2) * -2, 3, 3, i % 2 ? "#e2584a" : "#8dbb4c"); // apples
    c.line(cx - 92, deck - 83, cx - 92, deck - 62, INK); box(c, cx - 101, deck - 63, 18, 14);
  } else { c.line(cx - 92, deck - 83, cx - 92, deck - 52, INK); c.box(cx - 95, deck - 52, 7, 5, gold[4], INK); }
  c.outline(INK);
  foam(c, cx - 2, water - 1, 118, bob);
  return c;
}

/** state 0: dark and quiet. 1 to 3: every window is lit, and the flags move. */
function harbourHall(state: number): Canvas {
  const c = new Canvas(336, 276), cx = 168, base = 270, on = state > 0;
  const wall = (x: number, y: number, edge: number) => (y > base - 12 ? stoneWall(x, y) : x > edge ? plaster[2] : hash(x >> 2, y >> 2, 77) > 0.95 ? SHADE : CREAM);
  c.box(cx - 98, base - 176, 18, 56, (x, y) => stoneWall(x, y, x > cx - 88), INK); c.box(cx - 101, base - 180, 24, 6, paleStone[4], INK); // chimney
  // Two wings with blue roofs
  for (const s of [-1, 1]) {
    const x = s < 0 ? cx - 150 : cx + 40;
    c.box(x, base - 92, 111, 92, (px, py) => wall(px, py, x + 92), INK); c.rect(x + 1, base - 50, 109, 4, NAVY);
    c.polygon([[x - 9, base - 90], [x + 12, base - 134], [x + 99, base - 134], [x + 120, base - 90]], (px, py) => { const row = Math.floor((base - py) / 8); return (base - py) % 8 === 0 ? "#274a63" : (px + (row % 2) * 6) % 12 === 0 ? "#33607d" : py < base - 126 ? "#7db4cc" : px > x + 84 ? "#3a6c8a" : "#4c86a5"; });
    c.box(x - 10, base - 93, 131, 6, CREAM, INK);
    for (let i = 0; i < 3; i++) { pane(c, x + 13 + i * 33, base - 80, 17, 21, on); pane(c, x + 13 + i * 33, base - 38, 17, 22, on); }
    // A round window in the roof
    c.ellipse(x + 55, base - 111, 11, 11, INK); c.ellipse(x + 55, base - 111, 10, 10, CREAM); c.ellipse(x + 55, base - 111, 7, 7, on ? window[2] : DARK[1]); c.rect(x + 55, base - 118, 1, 15, INK); c.rect(x + 48, base - 111, 15, 1, INK);
  }
  // The clock tower in the middle
  c.box(cx - 36, base - 190, 73, 190, (x, y) => (x < cx - 29 || x > cx + 29 ? stoneWall(x, y, x > cx + 29) : wall(x, y, cx + 18)), INK);
  c.box(cx - 42, base - 194, 85, 8, paleStone[4], INK);
  c.polygon([[cx - 44, base - 193], [cx, base - 240], [cx + 45, base - 193]], (x, y) => ((base - y) % 8 === 0 ? orangeRoof[0] : x < cx - 8 ? orangeRoof[4] : x < cx + 12 ? orangeRoof[3] : orangeRoof[1]));
  c.ellipse(cx, base - 160, 22, 22, INK); c.ellipse(cx, base - 160, 21, 21, gold[3]); c.ellipse(cx, base - 160, 17, 17, INK); c.ellipse(cx, base - 160, 16, 16, on ? window[3] : "#b9b7a8");
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.rect(cx + Math.cos(a) * 13 - 0.5, base - 160 + Math.sin(a) * 13 - 0.5, 2, 2, INK); }
  c.line(cx, base - 160, cx + (on ? 0 : -7), base - 160 - (on ? 10 : -4), INK, 2); c.line(cx, base - 160, cx + (on ? 7 : 3), base - 160 + (on ? 3 : 6), INK, 2);
  for (const x of [-22, 9]) pane(c, cx + x, base - 122, 13, 24, on);
  // Big door under a striped roof
  c.box(cx - 21, base - 54, 43, 54, stone[4], INK); c.box(cx - 17, base - 50, 35, 50, (x, y) => (on ? window[Math.abs(x - cx) < 9 && y < base - 8 ? 3 : 1] : (x - cx + 17) % 6 === 0 ? tealRoof[0] : tealRoof[1]), INK);
  if (on) { for (const x of [cx - 17, cx + 11]) c.box(x, base - 50, 7, 50, tealRoof[1], INK); } else { c.rect(cx, base - 49, 1, 49, INK); for (const x of [cx - 4, cx + 4]) c.ellipse(x, base - 24, 1.6, 1.6, gold[4]); }
  for (let i = 0; i < 9; i++) for (let y = 0; y < 13; y++) c.rect(cx - 30 + i * 6.7 - (y * (4 - i)) / 14, base - 70 + y, 7, 1, i % 2 ? CREAM : NAVY); c.rect(cx - 33, base - 57, 67, 2, INK);
  c.rect(cx, base - 262, 2, 24, wood[1]); flag(c, cx, base - 264, on ? RED : "#8c8c8c", state, on ? 22 : 9);
  if (on) {
    const colors = [RED, window[2], "#3f9d5a", "#8fd3ee", "#ecb5d2"]; // strings of small flags
    for (const s of [-1, 1]) for (let i = 1; i < 10; i++) { const x = cx + s * (38 + i * 11.4), y = base - 190 + i * 7 + Math.sin((i / 10) * Math.PI) * 13; c.polygon([[x - 4, y], [x + 4, y], [x + Math.sin(state * 2 + i), y + 9]], colors[(i + (s < 0 ? 0 : 2)) % 5]); c.line(x - s * 6, y - 4, x + s * 6, y + 1, INK); }
  }
  c.outline(INK);
  return c;
}

/** Another harbour, far away. state 0: dark. 1 and 2: it answers with its light. */
function isle(state: number): Canvas {
  const c = new Canvas(120, 82), cx = 60, base = 70, on = state > 0;
  c.ellipse(cx, base, 46, 9, sand[1]); c.ellipse(cx - 2, base - 4, 40, 9, meadow[2]); c.ellipse(cx - 10, base - 7, 26, 6, meadow[3]);
  foliage(c, [{ x: cx - 27, y: base - 19, r: 9 }, { x: cx - 18, y: base - 24, r: 9 }, { x: cx - 21, y: base - 14, r: 8 }], bush, 12, 0.1); c.rect(cx - 22, base - 9, 3, 6, wood[1]);
  c.box(cx - 6, base - 25, 25, 20, (x) => (x > cx + 11 ? SHADE : CREAM), INK); c.polygon([[cx - 10, base - 24], [cx - 2, base - 37], [cx + 15, base - 37], [cx + 23, base - 24]], (_, y) => orangeRoof[(base - y) % 5 === 0 ? 1 : 3]);
  pane(c, cx - 1, base - 20, 6, 7, on); c.rect(cx + 11, base - 16, 5, 11, wood[1]);
  c.box(cx + 26, base - 40, 9, 35, (_, y) => (Math.floor((base - y) / 9) % 2 ? CREAM : RED), INK); c.box(cx + 25, base - 48, 11, 9, on ? window[3] : DARK[1], INK); c.polygon([[cx + 23, base - 48], [cx + 30, base - 55], [cx + 38, base - 48]], tealRoof[1]);
  c.outline(INK);
  for (let k = 0; k < 2; k++) for (let a = 0; a < 90; a++) { const t = (a / 90) * Math.PI * 2; if (hash(a >> 2, k + state, 8) > 0.35) c.set(cx + Math.cos(t) * (50 + k * 5), base + 1 + Math.sin(t) * (10 + k * 1.4), "#e2f4ec", 0.8 - k * 0.35); }
  if (state === 2) for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; c.line(cx + 30 + Math.cos(t) * 11, base - 44 + Math.sin(t) * 11, cx + 30 + Math.cos(t) * 16, base - 44 + Math.sin(t) * 16, BEAM, 2); }
  return c;
}

function sailboat(bob: number): Canvas {
  const c = new Canvas(92, 100), cx = 44, water = 92, y = water - 13 + bob;
  c.polygon([[cx - 32, y - 3], [cx + 34, y - 5], [cx + 22, water], [cx - 20, water]], (_, py) => wood[py < y + 1 ? 5 : py < y + 5 ? 3 : 2]);
  c.rect(cx - 1, y - 70, 3, 68, wood[2]);
  c.polygon([[cx + 4, y - 66], [cx + 34, y - 12], [cx + 4, y - 9]], (x, py) => ((py - y + 70) % 18 < 5 ? RED : x > cx + 18 ? SHADE : CREAM));
  c.polygon([[cx - 4, y - 58], [cx - 27, y - 10], [cx - 4, y - 9]], (x) => (x < cx - 14 ? SHADE : CREAM));
  c.polygon([[cx + 1, y - 77], [cx + 14, y - 73 + bob], [cx + 1, y - 69]], tealRoof[3]);
  c.outline(INK); foam(c, cx, water, 26, bob);
  return c;
}

function rowboat(): Canvas {
  const c = new Canvas(66, 32);
  c.polygon([[5, 9], [60, 9], [50, 25], [15, 25]], (_, y) => wood[y < 12 ? 5 : y < 18 ? 3 : 2]); c.polygon([[11, 11], [54, 11], [48, 16], [17, 16]], wood[0]);
  c.box(24, 10, 6, 7, wood[4], INK); c.box(38, 10, 6, 7, wood[4], INK); c.line(16, 5, 50, 14, wood[5], 2); c.outline(INK); foam(c, 33, 26, 20, 1);
  return c;
}

function anchor(): Canvas {
  const c = new Canvas(44, 52), cx = 22;
  c.ellipse(cx, 8, 5, 5, steel[2]); c.ellipse(cx, 8, 2.4, 2.4, INK); c.box(cx - 2, 12, 5, 32, steel[2], steel[0]); c.box(cx - 10, 16, 21, 4, steel[3], steel[0]);
  for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI; c.rect(cx + Math.cos(a) * 15 - 2, 31 + Math.sin(a) * 13, 5, 4, steel[k > 12 ? 3 : 1]); } for (const s of [-1, 1]) c.polygon([[cx + s * 19, 33], [cx + s * 10, 33], [cx + s * 15, 24]], steel[2]);
  c.outline(INK);
  return c;
}

/** A fishing net that dries on two posts. */
function fishNet(): Canvas {
  const c = new Canvas(66, 50);
  for (const x of [7, 55]) c.box(x, 5, 5, 40, wood[3], INK); c.box(4, 6, 58, 4, wood[4], INK);
  for (let x = 12; x < 55; x++) for (let y = 10; y < 36 + Math.sin(x / 7) * 4; y++) if ((x + y) % 7 === 0 || (x - y + 70) % 7 === 0) c.set(x, y, "#e6dcc0");
  for (let x = 14; x < 55; x += 8) c.ellipse(x, 37 + Math.sin(x / 7) * 4, 2.4, 2.4, RED);
  c.polygon([[24, 22], [36, 17], [40, 22], [36, 27]], "#8fd3ee"); c.polygon([[26, 22], [20, 18], [20, 26]], "#6cb0c8"); c.set(36, 21, INK);
  c.outline(INK);
  return c;
}

export function harbourGround(): Canvas {
  const c = new Canvas(MAP_WIDTH, MAP_HEIGHT), next = random(61);
  const depth = (x: number, y: number) => seaDepth(x, y) + (noise(x / 9, y / 7, 71) - 0.5) * 7;
  // The stone quay for the big ship, and the places in front of the buildings
  const quay = (x: number, y: number) => Math.min(x - 586, 962 - x, y - 382, 462 + Math.sin(x / 30) * 4 - y);
  const yards = [[370, 390, 206, 52], [390, 640, 74, 26], [160, 616, 96, 26], [640, 616, 96, 26]];
  const yard = (x: number, y: number) => Math.max(...yards.map(([px, py, rx, ry]) => 1 - Math.pow(Math.abs((x - px) / rx), 3) - Math.pow(Math.abs((y - py) / ry), 3))) + (noise(x / 13, y / 8, 72) - 0.5) * 0.3;
  const cape = (x: number, y: number) => Math.hypot((x - 1034) / 150, (y - 638) / 84) + (noise(x / 14, y / 10, 73) - 0.5) * 0.16;
  for (let y = 0; y < MAP_HEIGHT; y++) for (let x = 0; x < MAP_WIDTH; x++) {
    const d = depth(x, y), q = quay(x, y), flat = seaDepth(x, y);
    if (q >= 0 && flat <= 6) {
      const row = Math.floor(y / 9), at = x + (row % 2) * 8;
      c.set(x, y, q < 1 ? INK : y < 391 ? paleStone[x % 22 === 0 ? 0 : y < 385 ? 4 : 3] : y % 9 === 0 || at % 16 === 0 ? stone[1] : stone[2 + Math.floor(hash(Math.floor(at / 16), row, 74) * 2.4)]);
      continue;
    }
    if (d > 0) {
      const wave = noise(x / 34, y / 6, 75), far = d / 210 + (noise(x / 60, y / 26, 76) - 0.5) * 0.25;
      let color = sea[far > 0.62 ? 0 : far > 0.3 ? 1 : far > 0.1 ? 2 : 3];
      if (wave > 0.78) color = sea[far > 0.62 ? 1 : far > 0.3 ? 2 : 3];
      if (wave > 0.7 && hash(x >> 3, y, 77) > 0.985) color = sea[4];
      if (d < 15) color = sea[4]; if (d < 4 || (d > 9 && d < 11 && noise(x / 11, y / 9, 78) > 0.45)) color = sea[5];
      c.set(x, y, color);
      continue;
    }
    const rocky = cape(x, y), neck = Math.max(0, 1.5 - rocky) * 90, beach = -d + (x < 960 ? neck : 0);
    if (rocky < 1.12 && x > 905 + noise(x / 9, y / 9, 91) * 26) { c.set(x, y, d > -6 ? stone[0] : stone[noise(x / 12, y / 7, 79) > 0.62 ? 4 : noise(x / 7, y / 5, 80) > 0.45 ? 3 : 2]); if (rocky < 0.62 + noise(x / 9, y / 7, 81) * 0.2 || (x < 950 && Math.abs(y - 640) < 50)) c.set(x, y, meadow[noise(x / 20, y / 12, 82) > 0.5 ? 3 : 2]); continue; }
    if (beach < 30 + noise(x / 40, y / 40, 83) * 12) { c.set(x, y, beach < 5 ? sand[0] : hash(x, y, 84) > 0.94 ? sand[1] : sand[noise(x / 24, y / 10, 85) > 0.5 ? 3 : 2]); continue; }
    const n = noise(x / 90, y / 46, 86) * 0.6 + noise(x / 24, y / 14, 87) * 0.28 + noise(x / 5, y / 3, 88) * 0.12;
    c.set(x, y, meadow[n < 0.4 ? 1 : n > 0.64 ? 3 : 2]);
    const g = yard(x, y);
    if (g > 0) c.set(x, y, g < 0.07 ? paleStone[0] : hash(x >> 2, y >> 1, 89) > 0.85 ? paleStone[4] : paleStone[noise(x / 30, y / 16, 90) > 0.5 ? 3 : 2]);
  }
  const grassy = (x: number, y: number) => depth(x, y) < (cape(x, y) < 1.5 ? -8 : -46) && yard(x, y) < -0.05 && quay(x, y) < -8 && (x < 930 || cape(x, y) > 1.25);
  for (let i = 0; i < 1300; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, color = next() < 0.55 ? meadow[0] : meadow[4];
    if (grassy(x, y)) { c.line(x, y, x - 1, y - 3, color); c.line(x + 2, y, x + 2, y - 4, color); c.line(x + 4, y, x + 5, y - 2, color); }
  }
  for (let i = 0; i < 46; i++) {
    const x = next() * 940, y = next() * MAP_HEIGHT, petal = ["#fbf6e6", "#f3cf62", "#ecb5d2"][Math.floor(next() * 3)];
    for (let k = 0; k < 5; k++) { const fx = x + (next() - 0.5) * 28, fy = y + (next() - 0.5) * 15; if (grassy(fx, fy)) flower(c, fx, fy, petal); }
  }
  // Shells and stones on the beach, and rocks around the cape
  for (let i = 0; i < 900; i++) {
    const x = next() * MAP_WIDTH, y = next() * MAP_HEIGHT, d = depth(x, y);
    if (d > -8 || d < -26 || quay(x, y) > -10 || cape(x, y) < 1.5) continue;
    if (i % 9 === 0) rock(c, x, y, 3 + Math.floor(next() * 3));
    else if (i % 4 === 0) { c.rect(x, y, 3, 2, "#fffaf0"); c.set(x + 1, y - 1, "#ecb5d2"); }
  }
  for (let k = 0; k < 34; k++) { const a = -1.7 + (k / 33) * 3.5, x = 1032 + Math.cos(a) * (150 + next() * 8), y = 640 + Math.sin(a) * (88 + next() * 6); rock(c, x, y, 5 + Math.floor(next() * 8)); }
  // Posts for the ropes of the ship
  for (const x of [682, 930]) { c.box(x - 4, 386, 9, 11, steel[1], INK); c.box(x - 6, 383, 13, 5, steel[2], INK); }
  drawPath(c, smoothPath(harbourLayout.exitPath), 83, ["#a08a62", "#cdb98d", "#dccaa0", "#e8d9b4", "#f2e7cb"]);
  drawPath(c, mainPath(harbourLayout), 84);
  castShadows(c, harbourLayout);
  return c;
}

const numbered = (name: string, count: number, draw: (n: number) => Canvas) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`${name}-${i + 1}`, draw(i + 1)]));

export const harbourImages = (): Record<string, Canvas> => ({
  "harbour-gate": grounded(harbourGate(0), 74, 6), ...numbered("harbour-gate", 2, (n) => grounded(harbourGate(n), 74, 6)),
  "signal-tower": grounded(signalTower(0), 36, 6), ...numbered("signal-tower", 3, (n) => grounded(signalTower(n), 36, 6)),
  "weather-house": grounded(weatherHouse(0), 62, 6), ...numbered("weather-house", 2, (n) => grounded(weatherHouse(n), 62, 6)),
  lighthouse: grounded(lighthouse(null), 50, 7), ...numbered("lighthouse", 8, (n) => grounded(lighthouse(n - 1), 50, 7)),
  ...numbered("cargo-ship", 2, (n) => cargoShip(false, n - 1)), ...numbered("cargo-ship-full", 2, (n) => cargoShip(true, n - 1)),
  "harbour-hall": grounded(harbourHall(0), 158, 9), ...numbered("harbour-hall", 3, (n) => grounded(harbourHall(n), 158, 9)),
  isle: isle(0), ...numbered("isle", 2, isle), ...numbered("sailboat", 2, (n) => sailboat(n - 1)), rowboat: rowboat(), anchor: anchor(), "fish-net": fishNet(),
});
