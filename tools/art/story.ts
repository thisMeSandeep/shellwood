// The pictures of Mira's story. Everything important is above y = 158 and between x = 50 and x = 350, because the words and small screens cover the rest.
import { STORY_HEIGHT, STORY_WIDTH } from "../../src/content/story.ts";
import { Canvas, hash, noise, random } from "./canvas.ts";
import { figure } from "./characters.ts";
import { foliage } from "./nature.ts";
import { INK, gold, orangeRoof, stone, window, wood } from "./palette.ts";

const steel = ["#47525c", "#65737e", "#8796a0", "#abb8bf", "#d3dcdf"];
const beige = ["#8d8168", "#b5a888", "#d3c7a6", "#e8dec2", "#f7f0dc"];
const RED = "#d9404c", CREAM = "#fbf3df", GREEN = "#7ed957", SKY = "#8fd3ee";
const FLOOR = 150;

const digits: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "3": ["111", "001", "011", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "8": ["111", "101", "111", "101", "111"], "9": ["111", "101", "111", "001", "111"],
};

/** Colours from top to bottom, with soft pixel edges between them. */
function bands(c: Canvas, colors: string[], y1: number, y2: number): void {
  for (let y = y1; y < y2; y++) for (let x = 0; x < c.width; x++) {
    const t = ((y - y1) / (y2 - y1)) * colors.length - 0.5, i = Math.floor(t);
    c.set(x, y, colors[Math.max(0, Math.min(colors.length - 1, i + (t - i > 0.35 + hash(x, y, 3) * 0.3 ? 1 : 0)))]);
  }
}
function stars(c: Canvas, frame: number, below: number, count = 90): void {
  const next = random(17);
  for (let i = 0; i < count; i++) { const x = next() * c.width, y = next() * below; c.set(x, y, (i + frame) % 7 === 0 ? "#ffffff" : "#aab6dd", (i + frame) % 5 === 0 ? 0.4 : 0.9); if (i % 13 === 0) { c.set(x + 1, y, "#ffffff"); c.set(x, y + 1, "#ffffff"); } }
}
function glow(c: Canvas, x: number, y: number, r: number, color: string, strength = 0.07): void {
  for (let k = 6; k > 0; k--) c.ellipse(x, y, (r * k) / 6, (r * k) / 7, color, strength);
}
/** A calendar on the wall with the year. */
function calendar(c: Canvas, x: number, y: number, year: string): void {
  c.box(x, y, 46, 34, CREAM, INK); c.rect(x + 1, y + 1, 44, 8, RED); for (const dx of [10, 34]) c.rect(x + dx, y - 2, 2, 6, INK);
  [...year].forEach((n, k) => digits[n].forEach((row, j) => [...row].forEach((on, i) => { if (on === "1") c.rect(x + 5 + k * 9.5 + i * 2, y + 14 + j * 2.6, 2, 3, INK); })));
}
function room(wall: string[], floor: string[]): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT);
  c.rect(0, 0, c.width, FLOOR, (x, y) => (x % 40 === 0 ? wall[0] : y > FLOOR - 8 ? wall[0] : wall[1]));
  c.rect(0, FLOOR - 9, c.width, 1, INK); c.rect(0, FLOOR, c.width, 1, INK);
  c.rect(0, FLOOR + 1, c.width, c.height - FLOOR, (x, y) => { const row = Math.floor((y - FLOOR) / 12); return (y - FLOOR) % 12 === 0 || (x + row * 37) % 74 === 0 ? floor[0] : floor[hash(Math.floor((x + row * 37) / 74), row, 4) > 0.5 ? 1 : 2]; });
  return c;
}
const stand = (c: Canvas, image: Canvas, x: number, y: number, flip = false) => { c.ellipse(x, y - 1, 11, 3, "#1c140e", 0.3); c.draw(image, Math.round(x - image.width / 2), y - image.height, flip); };

function fire(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT);
  bands(c, ["#11162e", "#18203f", "#232c54", "#33406c", "#4b5484"], 0, 130); stars(c, frame, 95);
  c.ellipse(310, 36, 15, 15, "#f7efcf"); c.ellipse(305, 33, 3, 3, "#ded3a8"); c.ellipse(314, 42, 2, 2, "#ded3a8"); glow(c, 310, 36, 38, "#f7efcf", 0.03);
  for (let x = 0; x < c.width; x++) { const h1 = 106 + Math.sin(x / 47) * 9 + Math.sin(x / 19) * 3, h2 = 124 + Math.sin(x / 61 + 2) * 6; c.rect(x, h1, 1, 60, "#1d2946"); c.rect(x, h2, 1, 110, "#1f3336"); }
  // The village sleeps behind them
  for (const [x, y, w] of [[70, 126, 26], [104, 121, 20], [282, 121, 24], [318, 127, 28]]) {
    c.rect(x, y - 13, w, 14, "#39405a"); c.polygon([[x - 4, y - 12], [x + w / 2, y - 25], [x + w + 3, y - 12]], "#262b45");
    c.rect(x + 5, y - 9, 5, 5, window[1]); if (w > 22) c.rect(x + w - 10, y - 9, 5, 5, window[2]); glow(c, x + 8, y - 6, 11, window[1], 0.05);
  }
  const dark = ["#0f1f24", "#152a2d", "#1c3634", "#24433b", "#2f5243", "#3b624c"];
  for (const [x, y, r] of [[18, 96, 26], [48, 112, 18], [376, 92, 28], [346, 114, 17]]) { c.rect(x - 3, y, 6, 50, "#2a1d1c"); foliage(c, [{ x, y, r }, { x: x - r * 0.6, y: y + r * 0.5, r: r * 0.7 }, { x: x + r * 0.6, y: y + r * 0.5, r: r * 0.7 }], dark, x + 3, 0.08); }
  c.rect(0, 140, c.width, 90, (x, y) => (noise(x / 20, y / 6, 5) > 0.55 ? "#2a4639" : "#243c34"));
  glow(c, 200, 148, 120, "#f5a04a", 0.075); glow(c, 200, 150, 60, "#ffd27a", 0.08);
  // Logs to sit on, stones and the fire
  for (const x of [118, 283]) { c.box(x - 20, 147, 40, 10, (_, y) => wood[y < 150 ? 4 : 2], INK); c.ellipse(x + 19, 152, 4, 5, INK); c.ellipse(x + 19, 152, 3, 4, wood[5]); }
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; c.ellipse(200 + Math.cos(a) * 20, 156 + Math.sin(a) * 6, 4, 3, INK); c.ellipse(200 + Math.cos(a) * 20, 155 + Math.sin(a) * 6, 3, 2, stone[k % 2 ? 3 : 2]); }
  c.line(188, 156, 212, 148, INK, 6); c.line(188, 156, 212, 148, wood[3], 4); c.line(212, 156, 188, 148, INK, 6); c.line(212, 156, 188, 148, wood[2], 4);
  const tip = [0, 4, -3][frame], flame = (w: number, h: number, color: string) => c.polygon([[200 - w, 152], [200 - w * 0.9, 152 - h * 0.45], [200 - w * 0.4, 152 - h * (0.6 + frame * 0.05)], [200 + tip * (w / 12), 152 - h], [200 + w * 0.5, 152 - h * (0.65 - frame * 0.05)], [200 + w * 0.95, 152 - h * 0.4], [200 + w, 152], [200, 156]], color);
  flame(14, 41 - frame * 2, "#d9502a"); flame(10, 30 + frame, "#f29a35"); flame(6, 19 - frame, "#ffe07a");
  for (let k = 0; k < 7; k++) { const t = ((k * 13 + frame * 9) % 60); c.set(200 + Math.sin(k * 2 + t / 8) * (6 + t / 6), 112 - t * 0.9, "#ffc46a"); }
  return c;
}

/** The operating system in the middle, and everything that it looks after around it. */
function computer(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT);
  c.rect(0, 0, c.width, c.height, (x, y) => (x % 20 === 0 || y % 20 === 0 ? "#1d4a4c" : "#173d41"));
  for (let k = 0; k < 40; k++) { const x = Math.floor(hash(k, 1, 7) * 20) * 20, y = Math.floor(hash(k, 2, 7) * 12) * 20; c.line(x, y, x + 40, y, "#2a6a62", 2); c.line(x + 40, y, x + 40, y + 20, "#2a6a62", 2); c.ellipse(x, y, 3, 3, "#c9a24a"); }
  const wires: [number, number][][] = [[[200, 84], [150, 84], [150, 42], [106, 42]], [[200, 84], [150, 84], [150, 124], [106, 124]], [[200, 84], [250, 84], [250, 42], [294, 42]], [[200, 84], [250, 84], [250, 124], [294, 124]]];
  wires.forEach((wire, w) => {
    for (let i = 1; i < wire.length; i++) { c.line(...wire[i - 1], ...wire[i], INK, 8); } for (let i = 1; i < wire.length; i++) c.line(...wire[i - 1], ...wire[i], gold[3], 4);
    // Small lights run along the wires
    for (let p = 0; p < 4; p++) { let d = ((p * 34 + frame * 11 + w * 9) % 136); for (let i = 1; i < wire.length; i++) { const [a, b] = [wire[i - 1], wire[i]], l = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (d <= l) { c.ellipse(a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, 3, 3, "#fffbe0"); break; } d -= l; } }
  });
  const card = (x: number, y: number) => { c.box(x - 34, y - 26, 68, 52, "#0f2c30", INK); c.box(x - 32, y - 28, 64, 52, CREAM, INK); };
  card(82, 42); c.box(60, 24, 44, 28, INK, INK); c.rect(62, 26, 40, 24, "#24565e"); for (let i = 0; i < 4; i++) c.rect(65, 29 + i * 5, 12 + ((i * 9) % 20) + (i === 3 ? frame * 4 : 0), 2, i % 2 ? GREEN : window[2]); c.rect(78, 53, 8, 5, steel[1]); c.rect(72, 58, 20, 3, steel[1]);
  card(82, 124); c.box(56, 112, 52, 24, steel[3], INK); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) c.rect(59 + i * 6, 115 + j * 6, 5, 4, (i + j * 3) % 7 === frame ? window[1] : CREAM); c.rect(70, 133, 24, 2, CREAM);
  card(318, 42); c.box(296, 26, 18, 8, gold[3], INK); c.box(296, 31, 44, 28, gold[4], INK); c.rect(297, 32, 42, 3, gold[5]); for (const y of [41, 47, 53]) c.rect(303, y, 26, 2, gold[2]);
  card(318, 124); c.box(295, 104, 46, 38, SKY, INK); c.rect(296, 105, 44, 6, "#3f6590"); for (const [i, x] of [298, 303, 308].entries()) c.rect(x, 107, 3, 3, [RED, window[1], GREEN][i]); { const b = frame - 1; c.ellipse(311, 133 + b, 4, 3, INK); c.ellipse(325, 130 + b, 4, 3, INK); c.line(314, 132 + b, 314, 118 + b, INK, 2); c.line(328, 129 + b, 328, 115 + b, INK, 2); c.line(314, 118 + b, 328, 115 + b, INK, 3); }
  // The heart, with a turning gear and a friendly face
  glow(c, 200, 84, 74, "#ffe59a", 0.08);
  for (let k = 0; k < 12; k++) { const a = ((k + frame / 3) / 12) * Math.PI * 2; c.ellipse(200 + Math.cos(a) * 40, 84 + Math.sin(a) * 40, 6, 6, INK); c.ellipse(200 + Math.cos(a) * 40, 84 + Math.sin(a) * 40, 5, 5, gold[3]); }
  c.ellipse(200, 84, 40, 40, INK); c.ellipse(200, 84, 39, 39, (x, y) => gold[x + y < 262 ? 5 : x + y < 306 ? 4 : 3]); c.ellipse(200, 84, 29, 29, INK); c.ellipse(200, 84, 28, 28, (x, y) => (x + y < 268 ? "#4f9e98" : "#3b7f84"));
  for (const x of [189, 211]) { c.ellipse(x, 79, 4, frame === 2 ? 1 : 5, "#ffffff"); if (frame !== 2) c.ellipse(x + 1, 80, 2, 3, INK); } for (let k = -8; k <= 8; k++) c.rect(200 + k, 92 + Math.sqrt(64 - k * k) * 0.6, 1, 2, "#ffffff");
  return c;
}

function unix(frame: number): Canvas {
  const c = room(["#8ea394", "#a5b8a6"], ["#7b6a55", "#9c8768", "#a99474"]);
  c.box(20, 14, 360, 7, "#fffdf0", "#7c8f82"); // a long lamp on the ceiling
  // A computer as big as a wardrobe
  for (const [k, x] of [58, 112, 166].entries()) {
    c.box(x, 32, 54, 119, (px) => (px < x + 4 ? beige[4] : px > x + 47 ? beige[1] : beige[3]), INK); c.rect(x + 1, 33, 52, 7, "#3f6590");
    if (k < 2) for (const y of [59, 92]) {
      c.box(x + 6, y - 15, 42, 31, "#39424c", INK); c.ellipse(x + 27, y, 13, 13, INK); c.ellipse(x + 27, y, 12, 12, steel[3]); c.ellipse(x + 27, y, 8, 8, "#6b4a35");
      for (let s = 0; s < 3; s++) { const a = (s / 3) * Math.PI * 2 + frame * 0.7 + k; c.line(x + 27, y, x + 27 + Math.cos(a) * 11, y + Math.sin(a) * 11, steel[4], 2); } c.ellipse(x + 27, y, 3, 3, INK);
    } else {
      c.box(x + 6, 46, 42, 58, "#39424c", INK); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) c.rect(x + 10 + i * 6, 50 + j * 9, 3, 3, hash(i + frame * 7, j, 9) > 0.5 ? [window[2], "#ff8a5a", GREEN][j % 3] : "#5d6872");
    }
    for (let i = 0; i < 7; i++) c.box(x + 7 + i * 6, 114, 4, 7, i % 2 ? RED : CREAM, INK); for (let y = 127; y < 146; y += 4) c.rect(x + 8, y, 38, 2, beige[1]);
  }
  calendar(c, 236, 40, "1969");
  // A teletype: a typewriter that is connected to the computer
  c.box(280, 112, 62, 6, wood[4], INK); for (const x of [284, 334]) c.box(x, 117, 5, 36, wood[3], INK);
  c.box(286, 90, 48, 23, steel[2], INK); c.rect(287, 91, 46, 4, steel[4]); c.polygon([[280, 112], [287, 102], [322, 102], [326, 112]], steel[1]); for (let i = 0; i < 6; i++) c.rect(287 + i * 6, 106, 4, 3, CREAM);
  c.box(297, 70 - frame * 2, 28, 24 + frame * 2, CREAM, INK); for (let y = 74 - frame * 2; y < 90; y += 4) c.rect(300, y, 10 + ((y * 7) % 12), 1, "#4a5a6a");
  const ken = figure({ hair: ["#3a2a20", "#5a4030", "#7a5a42"], top: ["#8d8a80", "#c9c4b4", "#ece7d8"], beard: true }, "right", frame === 1 ? 1 : 0);
  const dennis = figure({ hair: ["#2c211b", "#46342a", "#6b5140"], top: ["#2f4a6b", "#4a6f9c", "#7ba0c8"], beard: true }, "down");
  stand(c, ken, 264, 157); stand(c, dennis, 226, 157);
  return c;
}

function padlock(c: Canvas, x: number, y: number, s = 1): void {
  for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI; c.rect(x + Math.cos(a) * 7 * s - 2, y - 2 + Math.sin(a) * 9 * s - 1, 4, 4, INK); } for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI; c.rect(x + Math.cos(a) * 7 * s - 1, y - 2 + Math.sin(a) * 9 * s, 2, 2, steel[3]); }
  c.box(x - 11 * s, y - 2, 22 * s, 17 * s, (px) => gold[px < x - 4 * s ? 4 : px < x + 5 * s ? 3 : 2], INK); c.ellipse(x, y + 5 * s, 2.4 * s, 2.4 * s, INK); c.rect(x - 1, y + 5 * s, 3, 6 * s, INK);
}

function locked(frame: number): Canvas {
  const c = room(["#30374a", "#3b4459"], ["#262c3b", "#2f3647", "#353d50"]);
  for (const x of [70, 200, 330]) { c.polygon([[x - 10, 0], [x + 10, 0], [x + 52, FLOOR], [x - 52, FLOOR]], "#465068"); c.box(x - 12, 0, 24, 6, steel[1], INK); }
  for (const [k, x] of [96, 200, 304].entries()) {
    c.ellipse(x, 153, 42, 5, "#141926", 0.5); c.box(x - 36, 40, 72, 112, (px) => steel[px < x - 30 ? 3 : px > x + 26 ? 0 : 1], INK); c.box(x - 27, 50, 54, 30, "#1b2130", INK); c.rect(x - 22, 63 + ((frame + k) % 3), 8, 2, "#5a6a80");
    for (let y = 126; y < 146; y += 5) c.rect(x - 26, y, 52, 2, steel[0]);
    // Chains
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const px = x + s * (-34 + i * 4.2), py = 74 + i * 3.6; c.ellipse(px, py, 3.2, 2.4, INK); c.ellipse(px, py, 1.9, 1.2, steel[i % 2 ? 4 : 3]); }
    padlock(c, x, 102 + (k === 1 && frame === 1 ? 1 : 0), 1.25);
  }
  return c;
}

function free(frame: number): Canvas {
  const c = room(["#c9a878", "#d9bb8c"], ["#7d5430", "#9a6b3f", "#a9784a"]);
  // An open door with sunlight
  c.box(236, 34, 82, 118, wood[3], INK); c.rect(242, 40, 70, 111, (_, y) => (y < 92 ? SKY : y < 100 ? "#b9dfa0" : "#8fbf62")); c.ellipse(293, 58, 9, 9, window[3]); for (const [x, y] of [[258, 56], [266, 53], [273, 57]]) c.ellipse(x + frame, y, 7, 4, "#ffffff");
  c.polygon([[242, 151], [312, 151], [338, 200], [204, 200]], "#e9c98f"); c.polygon([[242, 40], [222, 50], [222, 166], [242, 151]], wood[4]); c.line(222, 50, 222, 166, INK); c.line(242, 40, 222, 50, INK); c.line(222, 166, 242, 151, INK); c.ellipse(227, 108, 2, 2, gold[4]);
  // An open lock on the floor
  c.box(196, 146, 20, 14, gold[3], INK); for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; c.rect(199 + Math.cos(a) * 7, 144 + Math.sin(a) * 8, 3, 3, steel[2]); } c.ellipse(206, 152, 2, 2, INK);
  // A desk with a terminal
  c.box(62, 112, 76, 6, wood[4], INK); for (const x of [66, 128]) c.box(x, 117, 6, 36, wood[2], INK); c.box(76, 78, 44, 34, beige[3], INK); c.box(81, 83, 34, 23, "#183230", INK); for (let i = 0; i < 4; i++) c.rect(84, 86 + i * 5, 8 + ((i * 11 + frame * 3) % 18), 2, GREEN);
  calendar(c, 76, 28, "1983");
  // Pages with code fly out into the world
  for (const [k, [x, y]] of [[168, 84], [196, 62], [226, 78], [262, 74], [286, 92], [186, 108]].entries()) { const dy = Math.round(Math.sin(k * 2 + frame * 2.1) * 3), dx = frame * 2; c.polygon([[x + dx, y + dy], [x + 15 + dx, y - 4 + dy], [x + 18 + dx, y + 14 + dy], [x + 3 + dx, y + 18 + dy]], INK); c.polygon([[x + 1 + dx, y + 1 + dy], [x + 14 + dx, y - 3 + dy], [x + 17 + dx, y + 13 + dy], [x + 4 + dx, y + 16 + dy]], CREAM); for (let i = 0; i < 3; i++) c.line(x + 4 + dx, y + 4 + i * 4 + dy, x + 12 + dx, y + 2 + i * 4 + dy, i % 2 ? "#3b7f84" : "#8d8168"); }
  stand(c, figure({ hair: ["#2a1c17", "#46302a", "#6b4c3c"], top: ["#7a2f2a", "#b0483c", "#d87a5e"], beard: true, longHair: true }, "down", frame === 1 ? 1 : 0), 158, 157);
  return c;
}

function helsinki(frame: number): Canvas {
  const c = room(["#2b3354", "#36406a"], ["#3f2f38", "#523d43", "#5c464a"]);
  // The city behind the window
  c.box(208, 24, 104, 82, wood[4], INK); bands2(c, 213, 29, 94, 72, ["#1c2548", "#2b3564", "#4b4f86", "#86689a"]);
  for (let i = 0; i < 16; i++) c.set(216 + hash(i, 1, 5) * 88, 32 + hash(i, 2, 5) * 30, (i + frame) % 4 ? "#dfe6ff" : "#8a96c8");
  for (const [x, w, h] of [[213, 18, 18], [231, 14, 25], [277, 16, 22], [293, 14, 15]]) { c.rect(x, 101 - h, w, h, "#1a2040"); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) if (hash(x + i, j, 8) > 0.35) c.rect(x + 3 + i * 6, 104 - h + j * 6, 2, 3, window[1]); }
  c.rect(249, 78, 26, 23, "#222a50"); for (const [x, r, y] of [[262, 8, 76], [252, 3, 78], [272, 3, 78]]) { c.ellipse(x, y, r, r, "#2f3a68"); c.rect(x, y - r - 6, 1, 6, gold[4]); } // the cathedral
  c.rect(259, 29, 3, 72, wood[4]); c.rect(213, 63, 94, 3, wood[4]); c.box(204, 104, 112, 6, wood[5], INK);
  calendar(c, 148, 30, "1991");
  // Desk, lamp and the new computer
  glow(c, 126, 86, 76, "#9fd8ff", 0.05);
  c.box(62, 113, 118, 6, wood[4], INK); for (const x of [67, 168]) c.box(x, 118, 6, 35, wood[2], INK);
  c.box(84, 98, 58, 15, beige[3], INK); c.rect(120, 103, 16, 2, INK); c.rect(120, 107, 10, 1, beige[1]); c.set(88, 107, GREEN);
  c.box(88, 56, 50, 41, beige[4], INK); c.box(94, 61, 38, 28, "#0f1c28", INK); for (let i = 0; i < 5; i++) c.rect(97, 64 + i * 5, i === 4 ? 4 + frame * 6 : 9 + ((i * 13) % 20), 2, i === 0 ? window[2] : "#cfe6f2"); c.rect(104 + frame * 6, 84, 3, 3, "#ffffff"); c.rect(106, 97, 14, 2, beige[1]);
  c.box(146, 107, 28, 6, beige[2], INK); for (let i = 0; i < 6; i++) c.rect(149 + i * 4, 109, 3, 2, CREAM);
  c.box(68, 102, 10, 11, RED, INK); c.rect(65, 105, 3, 5, INK); for (let k = 0; k < 3; k++) c.set(72 + Math.sin(k + frame) * 2, 98 - k * 4, "#cfd6e8"); // coffee
  for (const [i, color] of [RED, "#3b7f84", gold[3], "#6b5da3", "#4a7a4a"].entries()) c.box(66 + i * 7, 22, 7, 24, color, INK); c.box(60, 46, 62, 5, wood[4], INK);
  stand(c, figure({ hair: ["#8a5f30", "#b98847", "#ddb36c"], top: ["#5b6b3a", "#83964f", "#aebd74"], glasses: true }, "right", frame === 1 ? 1 : 0), 192, 157, true);
  // A chair behind the student
  c.box(206, 118, 5, 36, wood[3], INK); c.box(196, 134, 15, 5, wood[4], INK); c.box(196, 138, 4, 16, wood[2], INK);
  return c;
}
function bands2(c: Canvas, x: number, y: number, w: number, h: number, colors: string[]): void {
  c.rect(x, y, w, h, (px, py) => { const t = ((py - y) / h) * colors.length; return colors[Math.min(colors.length - 1, Math.floor(t + (hash(px, py, 6) - 0.5) * 0.5))] ?? colors[0]; });
}

function world(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT), cx = 200, cy = 82, r = 66;
  bands(c, ["#0c1024", "#10162f", "#161e3d", "#1c264a"], 0, c.height); stars(c, frame, c.height, 170); glow(c, cx, cy, 96, "#6fb7e8", 0.045);
  c.ellipse(cx, cy, r + 1, r + 1, "#8fd3ee"); const land = (x: number, y: number) => noise(x / 21 + 3, y / 17 + 8, 31) * 0.7 + noise(x / 7, y / 6, 32) * 0.3;
  c.ellipse(cx, cy, r, r, (x, y) => { const shade = x + y > cx + cy + 44; return land(x, y) > 0.53 ? (shade ? "#3d6b45" : land(x, y) > 0.66 ? "#8fb15e" : "#639a52") : shade ? "#1c4a78" : x + y < cx + cy - 50 ? "#4b9ad0" : "#2f74ae"; });
  const homes: [number, number][] = [[205, 34], [160, 58], [238, 56], [186, 84], [246, 96], [152, 104], [214, 120], [178, 136]];
  // From the first home, lines go to all the others
  homes.forEach(([x, y], i) => {
    if (i) { const [ax, ay] = homes[i % 3 === 0 ? 0 : i - 1], mx = (ax + x) / 2, my = (ay + y) / 2 - 20; for (let s = 0; s <= 40; s++) { const t = s / 40, px = (1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * x, py = (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * y; const bright = (s + frame * 4 + i * 5) % 12 < 3; c.rect(px, py, bright ? 3 : 1, bright ? 3 : 1, bright ? "#ffffff" : "#ffe07a"); } }
  });
  for (const [i, [x, y]] of homes.entries()) { glow(c, x, y, 9, "#ffe07a", 0.12); c.box(x - 5, y - 4, 11, 9, i ? CREAM : window[2], INK); c.rect(x - 3, y - 2, 7, 5, (i + frame) % 3 ? "#24565e" : "#3b9a8a"); c.rect(x - 2, y + 5, 5, 2, INK); }
  // Letters from everywhere
  for (const [k, [x, y]] of [[74, 40], [92, 122], [314, 48], [322, 116], [66, 84], [338, 82]].entries()) { const side = x < 200 ? 1 : -1, px = x + side * frame * 4, py = y + Math.sin(k + frame) * 2; c.box(px - 9, py - 6, 19, 13, CREAM, INK); c.line(px - 8, py - 5, px, py + 1, INK); c.line(px, py + 1, px + 8, py - 5, INK); c.ellipse(px, py + 1, 1.6, 1.6, RED); for (let i = 1; i < 4; i++) c.set(px - side * (11 + i * 4), py, "#aab6dd"); }
  return c;
}

/** Our own drawing of a penguin. wave lifts the wing. */
function tux(c: Canvas, x: number, base: number, s: number, wave: number): void {
  const e = (dx: number, dy: number, rx: number, ry: number, color: string) => c.ellipse(x + dx * s, base + dy * s, rx * s, ry * s, color);
  const black = "#23262f", light = "#3d4350", orange = "#f0a030";
  for (const k of [-1, 1]) { e(k * 17, -4, 17, 7, INK); e(k * 17, -5, 15, 5.5, orange); e(k * 14, -7, 9, 2.4, "#ffc861"); }
  // Wings
  for (const k of [-1, 1]) { const up = k > 0 ? wave : 0; for (let i = 0; i < 12; i++) e(k * (30 + i * (0.9 + up * 1.8)), -68 + i * (3.6 - up * 6.6), 8 - i * 0.3, 7 - i * 0.2, i > 9 ? light : black); }
  e(0, -42, 36, 41, INK); e(0, -42, 34.5, 39.5, black); e(0, -36, 25, 32, "#fffdf4"); e(6, -28, 17, 22, "#f3ecd8"); e(0, -38, 22, 28, "#fffdf4");
  e(0, -93, 24, 25, INK); e(0, -93, 22.5, 23.5, black); e(-9, -105, 8, 6, light);
  for (const k of [-1, 1]) { e(k * 8, -97, 7, 9, "#ffffff"); e(k * 6.5, -95, 3.2, 4.6, INK); e(k * 5.8, -97, 1.3, 1.6, "#ffffff"); }
  e(0, -83, 13, 7, INK); e(0, -84, 11.5, 5.5, orange); e(-2, -86, 7, 2, "#ffc861"); e(0, -81, 9, 1, "#c9741a");
}

function penguin(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT);
  bands(c, ["#6fb9de", "#8fcde8", "#b5e0ef", "#dff2f4"], 0, 120);
  for (const [x, y, w] of [[60, 28, 24], [330, 40, 28], [270, 18, 16]]) for (let k = 0; k < 4; k++) c.ellipse(x + k * w * 0.4 + frame, y - (k % 2) * 4, w * 0.4, w * 0.24, "#ffffff");
  for (let x = 0; x < c.width; x++) { const peak = 84 + Math.abs(((x + 30) % 130) - 65) * 0.7 + noise(x / 6, 1, 4) * 5; c.rect(x, peak, 1, 60, (_, y) => (y < peak + 13 + noise(x / 4, 3, 5) * 8 ? "#ffffff" : "#8fb3cc")); }
  c.rect(0, 124, c.width, 110, (x, y) => (noise(x / 26, y / 7, 6) > 0.6 ? "#d8ecf3" : "#f3fbfc")); c.ellipse(200, 150, 74, 12, "#bfdfe9"); c.ellipse(200, 148, 74, 12, "#ffffff");
  tux(c, 200, 152, 1.12, [0, 0.9, 0.6][frame]);
  // Helpers bring new parts
  const helpers: [number, Parameters<typeof figure>[0], string][] = [
    [82, { hair: ["#2a1c22", "#46303a", "#73505a"], skin: ["#a3683f", "#c88c5c", "#c9704f"], top: ["#a4471a", "#dd7a30", "#f0a35a"], longHair: true }, "#4a86a5"], [124, { hair: ["#17141a", "#2d2833", "#514859"], skin: ["#74472b", "#97633f", "#a5604a"], top: ["#8a6a24", "#c39a3c", "#e6c46c"], beard: true }, RED],
    [276, { hair: ["#7d2a17", "#b84a2a", "#e08650"], skin: ["#dfa685", "#fbdcc2", "#f0a995"], top: ["#4a3f78", "#6b5da3", "#9489c8"] }, "#6fae4e"], [318, { hair: ["#8a8a90", "#c2c2c8", "#ececf0"], top: ["#2c5a62", "#3b7f84", "#62a5a2"], glasses: true }, gold[3]],
  ];
  helpers.forEach(([x, look, color], i) => { const left = x > 200, up = (i + frame) % 3 === 0 ? 1 : 0; stand(c, figure(look, "right", (i + frame) % 2 ? 1 : 0), x, 158, left); c.box(x + (left ? -22 : 8), 126 - up, 14, 14, color, INK); c.rect(x + (left ? -20 : 10), 128 - up, 6, 2, "#ffffff"); });
  return c;
}

function today(frame: number): Canvas {
  const c = room(["#1a2440", "#222e50"], ["#141b30", "#1b2440", "#202b4a"]);
  // Long rows of servers
  for (let k = 0; k < 9; k++) {
    const x = 4 + k * 44; c.box(x, 22, 40, 130, (px) => (px < x + 4 ? "#4a5874" : px > x + 34 ? "#1c2438" : "#2c3650"), INK);
    for (let j = 0; j < 14; j++) { c.rect(x + 5, 28 + j * 8.6, 29, 6, "#111829"); for (let i = 0; i < 6; i++) c.rect(x + 8 + i * 4, 30 + j * 8.6, 2, 2, hash(k * 9 + i + frame * 31, j, 12) > 0.45 ? [GREEN, SKY, window[2]][(j + k) % 3] : "#2c3a55"); }
  }
  glow(c, 200, 90, 130, "#5fb4e8", 0.03);
  // A phone in front
  c.ellipse(118, 154, 34, 5, "#080c18", 0.5); c.box(88, 42, 60, 112, "#20252f", INK); c.rect(90, 44, 2, 108, "#4c5563"); c.box(93, 50, 50, 92, INK, INK); c.rect(94, 51, 48, 90, (_, y) => (y < 80 ? "#6b8fd8" : y < 110 ? "#8f7fd0" : "#c98ac0")); c.rect(110, 46, 16, 2, "#4c5563");
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) c.box(98 + i * 14, 66 + j * 16 - ((i + j + frame) % 5 === 0 ? 1 : 0), 11, 11, [RED, window[1], "#6fae4e", SKY, CREAM][(i + j * 2) % 5], INK); c.rect(100, 56, 20, 4, "#ffffff"); c.ellipse(118, 147, 3, 3, "#4c5563");
  // A website on a screen
  c.ellipse(278, 154, 50, 5, "#080c18", 0.5); c.box(222, 58, 114, 74, "#2a303c", INK); c.box(227, 63, 104, 62, CREAM, INK); c.rect(228, 64, 102, 9, steel[3]); for (const [i, x] of [231, 236, 241].entries()) c.rect(x, 67, 3, 3, [RED, window[1], "#6fae4e"][i]); c.rect(250, 66, 60, 5, "#ffffff");
  c.rect(232, 78, 42, 26, SKY); c.ellipse(242, 86, 4, 4, window[2]); c.polygon([[232, 104], [250, 90], [262, 99], [268, 94], [274, 104]], "#6fae4e"); for (let i = 0; i < 5; i++) c.rect(280, 79 + i * 6, 20 + ((i * 17) % 26), 3, i ? "#8796a0" : INK); c.box(232, 109, 26 + frame * 2, 10, orangeRoof[3], INK); c.rect(264, 112, 40, 3, steel[2]);
  c.box(268, 131, 22, 14, steel[1], INK); c.box(252, 144, 54, 6, steel[2], INK);
  return c;
}

function mars(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT);
  bands(c, ["#8a5a48", "#b07a58", "#cf9a6c", "#e6bd8c"], 0, 120); c.ellipse(312, 34, 7, 7, "#fff1d8"); glow(c, 312, 34, 26, "#fff1d8", 0.05); c.set(92, 24, "#dff2ff"); c.set(93, 24, "#dff2ff"); c.set(92, 25, "#dff2ff");
  for (let x = 0; x < c.width; x++) { const far = 104 + Math.sin(x / 38) * 8 + noise(x / 9, 2, 3) * 6, near = 126 + Math.sin(x / 55 + 1) * 5; c.rect(x, far, 1, 40, "#a55f42"); c.rect(x, near, 1, 110, (_, y) => (noise(x / 24, y / 6, 9) > 0.6 ? "#cc7447" : noise(x / 5, y / 3, 10) > 0.72 ? "#99482c" : "#b85c38")); }
  const next = random(5); for (let i = 0; i < 34; i++) { const x = next() * 400, y = 134 + next() * 84, r = 2 + next() * 5; c.ellipse(x, y, r + 1, r * 0.7 + 1, "#5e2a1c"); c.ellipse(x, y - 1, r, r * 0.6, "#d58a5e"); }
  // The rover waits far away
  c.box(76, 112, 34, 10, CREAM, INK); for (const x of [80, 92, 105]) { c.ellipse(x, 126, 4.5, 4.5, INK); c.ellipse(x, 126, 2, 2, steel[3]); } c.rect(100, 96, 3, 16, INK); c.box(95, 91, 13, 7, steel[4], INK); c.line(78, 112, 70, 104, INK, 2);
  // The helicopter, with two rotors that turn in opposite directions
  const y = 84 + [0, -2, 1][frame], x = 216; c.ellipse(x, 154, 34, 4, "#6e2f1e", 0.55);
  for (const s of [-1, 1]) { c.line(x + s * 6, y + 12, x + s * 32, y + 48, INK, 3); c.line(x + s * 5, y + 12, x + s * 16, y + 46, steel[2], 2); c.rect(x + s * 32 - 3, y + 47, 7, 2, INK); }
  c.rect(x - 1, y - 46, 3, 50, INK); c.box(x - 16, y - 50, 33, 4, "#2f4f86", INK);
  for (const [k, dy] of [-30, -20].entries()) { const w = [58, 34, 50][(frame + k) % 3]; c.ellipse(x, y + dy, 60, 4, "#ffffff", 0.22); c.rect(x - w, y + dy - 1, w * 2 + 1, 4, INK); c.rect(x - w + 1, y + dy, w * 2 - 1, 2, steel[3]); c.box(x - 4, y + dy - 3, 9, 7, steel[1], INK); }
  c.box(x - 15, y - 8, 31, 24, (px) => (px < x - 6 ? "#f4d27a" : px < x + 8 ? gold[3] : gold[2]), INK); c.ellipse(x - 5, y + 5, 4, 4, INK); c.ellipse(x - 5, y + 5, 2, 2, SKY); c.rect(x + 4, y - 3, 8, 6, CREAM); c.rect(x + 5, y - 2, 3, 2, RED);
  return c;
}

/** The island of the game in the morning. Most of its windows are still dark. */
function island(frame: number): Canvas {
  const c = new Canvas(STORY_WIDTH, STORY_HEIGHT), sun = 200;
  bands(c, ["#3b3f78", "#6a5291", "#a96a96", "#e58a84", "#f8b878", "#fde0a0"], 0, 100);
  for (let k = 0; k < 14; k++) { const a = Math.PI + ((k + 0.5) / 14) * Math.PI, wide = 0.045 + ((k + frame) % 3) * 0.012; for (let d = 26; d < 190; d++) for (let w = -wide * d; w <= wide * d; w++) c.set(sun + Math.cos(a) * d - Math.sin(a) * w, 100 + Math.sin(a) * d + Math.cos(a) * w, "#ffeeb0", 0.12 * (1 - d / 190)); }
  c.ellipse(sun, 100, 24, 24, "#fff6d0"); c.ellipse(sun, 100, 20, 20, "#ffffff");
  c.rect(0, 100, c.width, 60, (x, y) => (Math.abs(x - sun) < 14 + (y - 100) * 1.1 && (y + frame) % 3 === 0 ? "#fff0b8" : noise(x / 22, (y + frame) / 3, 7) > 0.62 ? "#d9918c" : y < 114 ? "#a7728f" : "#6d5f8c"));
  // The island with its seven places
  const land = "#3d4a55", shade = "#2f3a48", dark = "#262f3d";
  for (let x = 92; x < 312; x++) { const t = (x - 92) / 220, h = Math.sin(t * Math.PI) ** 0.5 * 13 + Math.sin(x / 13) * 1.5; c.rect(x, 106 - h, 1, h + 3, (_, y) => (y < 107 - h ? "#f0b07c" : y > 103 ? shade : land)); }
  const roof = (x: number, y: number, w: number, h: number) => { c.rect(x, y - h, w, h, dark); c.polygon([[x - 2, y - h], [x + w / 2, y - h - w * 0.55], [x + w + 1, y - h]], shade); };
  roof(114, 97, 13, 7); roof(129, 95, 10, 6); roof(148, 93, 18, 9); // village and library
  c.rect(170, 82, 22, 12, dark); for (const x of [173, 180]) c.rect(x, 68, 4, 15, dark); // factory
  c.rect(202, 70, 26, 24, dark); for (const x of [198, 226]) { c.rect(x, 62, 7, 32, dark); c.polygon([[x - 1, 62], [x + 3, 53], [x + 8, 62]], shade); } for (let i = 0; i < 4; i++) c.rect(206 + i * 5, 67, 3, 4, dark); // castle
  c.polygon([[244, 94], [247, 72], [255, 72], [258, 94]], dark); for (const [dx, dy] of [[11, -9], [9, 11], [-11, 9], [-9, -11]]) c.line(251, 74, 251 + dx, 74 + dy, dark, 2); // windmill
  c.polygon([[285, 101], [287, 66], [294, 66], [296, 101]], dark); c.rect(286, 60, 9, 6, frame === 1 ? window[2] : shade); c.polygon([[284, 60], [290, 54], [297, 60]], dark); // lighthouse
  c.rect(119, 92, 3, 3, window[2]); glow(c, 120, 93, 7, window[2], 0.1); // only the village has a light
  for (const [x, y, w] of [[52, 34, 26], [320, 26, 30], [262, 48, 18], [104, 58, 18]]) for (let k = 0; k < 4; k++) c.ellipse(x + k * w * 0.45 + frame, y - (k % 2) * 2, w * 0.42, w * 0.13, "#f6b9a0");
  // The hill where they stand
  for (let x = 0; x < c.width; x++) { const h = 139 + ((x - 200) / 200) ** 2 * 18 + Math.sin(x / 9) * 0.8; c.rect(x, h, 1, 100, (_, y) => (y < h + 2 ? "#d9c06a" : noise(x / 18, y / 7, 8) > 0.58 ? "#55753f" : "#466337")); }
  for (let i = 0; i < 60; i++) { const x = hash(i, 1, 3) * 400, y = 150 + hash(i, 2, 3) * 70; c.line(x, y, x + (frame - 1), y - 4, i % 2 ? "#7d9a4e" : "#36502c"); }
  for (const x of [184, 218]) c.ellipse(x + 2, 158, 12, 3, "#2a3a22", 0.5);
  return c;
}

export const storyImages = (): Record<string, Canvas> => Object.fromEntries(
  Object.entries({ fire, computer, unix, locked, free, helsinki, world, penguin, today, mars, island }).flatMap(([name, draw]) => [0, 1, 2].map((frame) => [`story-${name}-${frame + 1}`, draw(frame)])),
);
