import { Canvas, hash, random } from "./canvas.ts";
import { INK, plaster, stone, window, wood } from "./palette.ts";

export function birchTrunk(c: Canvas, cx: number, top: number, base: number): void {
  for (let y = top; y <= base; y++) {
    const half = 2.6 + ((y - top) / (base - top)) * 1.4 + (y > base - 4 ? (y - base + 4) * 0.6 : 0);
    for (let x = Math.round(cx - half); x <= cx + half; x++) {
      const u = (x - cx) / half;
      const mark = hash(0, Math.floor(y / 3), 9) > 0.72 && u > (hash(1, Math.floor(y / 3)) - 0.5);
      c.set(x, y, mark ? "#6f6358" : u < -0.2 ? "#f3efe4" : u < 0.5 ? "#dcd5c6" : "#b5aa99");
    }
  }
}

const plank = (seed: number, size: number, vertical = false) => (x: number, y: number) => {
  const across = vertical ? x : y, along = vertical ? y : x;
  const k = across % size;
  if (k === 0) return wood[1];
  const grain = hash(Math.floor(along / 7), Math.floor(across / size) * 3 + k, seed) > 0.86;
  return wood[k === 1 ? 5 : grain ? 3 : 4];
};

function lamp(): Canvas {
  const c = new Canvas(30, 66);
  const brass = ["#7b4a18", "#b9792a", "#e0a63e", "#f6d576"];
  c.ellipse(20, 61, 7, 3, brass[1]);
  c.ellipse(20, 59, 5, 2, brass[2]);
  c.rect(19, 10, 3, 50, (x) => brass[x === 19 ? 3 : x === 20 ? 2 : 1]);
  c.ellipse(20, 8, 2.4, 2.4, brass[3]);
  c.line(19, 13, 13, 9, brass[2], 2);
  c.line(13, 9, 8, 11, brass[2], 2);
  c.rect(7, 12, 2, 3, brass[1]);
  c.rect(4, 15, 9, 2, brass[1]);
  c.rect(3, 17, 11, 9, (x, y) => (x === 3 || x === 13 ? brass[1] : window[y < 20 ? 3 : x < 9 ? 2 : 1]));
  c.rect(8, 17, 1, 9, brass[2]);
  c.rect(5, 26, 7, 2, brass[1]);
  c.outline(INK);
  return c;
}

function stall(awning: string[], goods: "apples" | "bread"): Canvas {
  const c = new Canvas(80, 78);
  const next = random(goods === "apples" ? 4 : 8);
  for (const x of [8, 69]) c.box(x, 22, 4, 52, wood[3], INK);
  c.rect(11, 32, 58, 16, "#5c3a22");
  c.box(6, 48, 68, 25, plank(2, 6, true), INK);
  c.box(4, 44, 72, 7, wood[4], INK);
  c.rect(5, 45, 70, 1, wood[5]);
  for (let i = 0; i < 3; i++) {
    const x = 8 + i * 22;
    c.box(x, 38, 20, 9, wood[2], INK);
    for (let k = 0; k < 9; k++) {
      const gx = x + 3 + (k % 5) * 3.4 + (k > 4 ? 1.6 : 0), gy = k > 4 ? 34 : 38;
      if (goods === "apples") {
        const [d, m, l] = i === 1 ? ["#6f8a24", "#a8bf3c", "#dbe57e"] : ["#8c2018", "#cf3e2c", "#f28a6a"];
        c.ellipse(gx, gy, 2.4, 2.4, d); c.ellipse(gx - 0.4, gy - 0.4, 1.7, 1.7, m); c.set(gx - 1, gy - 1, l);
      } else {
        c.ellipse(gx, gy, 3.2, 2.2, "#8f5320"); c.ellipse(gx, gy - 0.6, 2.6, 1.5, "#d9963f"); c.set(gx - 1, gy - 1, "#f5cf85"); c.set(gx + 1, gy - 1, "#f5cf85");
      }
    }
  }
  // Striped cloth roof with a scalloped edge
  for (let x = 1; x < 79; x++) {
    const stripe = Math.floor((x - 1) / 9.8);
    const edge = 26 + Math.round(Math.sin((((x - 1) % 9.8) / 9.8) * Math.PI) * 4);
    const inset = (y: number) => Math.max(0, 6 - y * 0.5);
    for (let y = 2; y <= edge; y++) {
      if (x < 1 + inset(y) || x > 78 - inset(y)) continue;
      const set = stripe % 2 ? ["#cdbb95", "#eadbb8", "#f8efd8"] : awning;
      c.set(x, y, y > 21 ? set[0] : y < 6 ? set[2] : (x - 1) % 9.8 < 1 ? set[0] : set[1]);
    }
  }
  c.outline(INK);
  for (let i = 0; i < 6; i++) c.set(12 + next() * 56, 58 + next() * 12, wood[2]);
  return c;
}

function well(): Canvas {
  const c = new Canvas(72, 88);
  for (const x of [12, 55]) c.box(x, 26, 6, 42, (px) => (px < x + 3 ? wood[4] : wood[2]), INK);
  c.box(14, 36, 44, 5, wood[3], INK);
  c.line(36, 40, 36, 54, "#d9c08a");
  c.box(31, 50, 11, 10, (x) => (x < 36 ? wood[4] : wood[2]), INK);
  c.rect(32, 53, 9, 1, stone[1]);
  c.ellipse(36, 63, 29, 10, stone[3]);
  c.ellipse(36, 63, 23, 7, "#24343a");
  c.ellipse(36, 65, 19, 4, "#3f848a");
  for (let y = 64; y < 84; y++) for (let x = 7; x <= 65; x++) {
    const curve = Math.sqrt(Math.max(0, 1 - ((x - 36) / 29) ** 2));
    const top = 63 + curve * 9, bottom = 74 + curve * 10;
    if (y < top || y > bottom) continue;
    const row = Math.floor((y - curve * 9) / 6);
    const col = Math.floor((x + (row % 2) * 6) / 11);
    const seam = Math.floor(y - curve * 9) % 6 === 0 || (x + (row % 2) * 6) % 11 === 0;
    const shade = x < 26 ? 3 : x < 48 ? 2 : 1;
    c.set(x, y, seam ? stone[0] : stone[Math.min(4, shade + (hash(col, row, 5) > 0.6 ? 1 : 0))]);
  }
  for (let x = 2; x < 70; x++) {
    const slope = Math.abs(x - 36) / 34;
    for (let y = Math.round(2 + slope * 16); y < 13 + slope * 17; y++) {
      const row = (y - Math.round(slope * 16)) % 6;
      const left = x < 36;
      c.set(x, y, row === 0 || x % 9 === 0 ? "#7a3212" : left ? (hash(Math.floor(x / 9), y - row) > 0.5 ? "#dd7a30" : "#c65f22") : "#a94c1c");
    }
  }
  c.outline(INK);
  return c;
}

function noticeBoard(): Canvas {
  const c = new Canvas(48, 48);
  for (const x of [6, 37]) c.box(x, 8, 5, 38, wood[3], INK);
  c.box(3, 10, 42, 24, plank(7, 6), INK);
  c.polygon([[0, 10], [24, 1], [47, 10]], wood[2]);
  c.line(1, 9, 24, 1, wood[4]); c.line(24, 1, 46, 9, wood[3]);
  const paper = (x: number, y: number, w: number, h: number) => {
    c.box(x, y, w, h, plaster[3], plaster[0]);
    for (let j = 3; j < h - 1; j += 2) c.rect(x + 2, y + j, w - 4 - (j % 4), 1, "#a08b6c");
    c.set(x + w / 2, y + 1, "#c33b2a");
  };
  paper(7, 14, 11, 14); paper(21, 13, 9, 9); paper(33, 16, 9, 13);
  c.outline(INK);
  return c;
}

function fence(): Canvas {
  const c = new Canvas(100, 30);
  for (const y of [9, 18]) c.rect(0, y, 100, 4, (_x, py) => (py === y ? wood[5] : py === y + 3 ? wood[1] : wood[3]));
  for (const x of [1, 32, 63, 93]) {
    c.rect(x, 3, 6, 25, (px) => (px === x ? wood[5] : px < x + 4 ? wood[3] : wood[2]));
    c.rect(x, 3, 6, 2, wood[5]);
  }
  c.outline(INK);
  return c;
}

function barrel(): Canvas {
  const c = new Canvas(24, 30);
  for (let y = 4; y < 28; y++) {
    const half = 8 + Math.sin(((y - 4) / 23) * Math.PI) * 2.4;
    for (let x = Math.round(12 - half); x < 12 + half; x++) {
      const hoop = y === 9 || y === 10 || y === 21 || y === 22;
      c.set(x, y, hoop ? stone[x < 12 ? 2 : 1] : x % 5 === 0 ? wood[1] : wood[x < 9 ? 4 : x < 15 ? 3 : 2]);
    }
  }
  c.ellipse(12, 5, 8, 3, wood[4]); c.ellipse(12, 5, 6, 2, wood[2]);
  c.outline(INK);
  return c;
}

function crate(): Canvas {
  const c = new Canvas(28, 26);
  c.box(1, 1, 26, 8, wood[5], INK);
  c.box(1, 8, 26, 17, plank(5, 5), INK);
  c.line(3, 23, 24, 10, wood[2], 2);
  c.box(1, 8, 4, 17, wood[3], INK); c.box(23, 8, 4, 17, wood[3], INK);
  return c;
}

function logPile(): Canvas {
  const c = new Canvas(56, 40);
  for (const [x, y] of [[9, 31], [23, 31], [37, 31], [47, 32], [16, 21], [30, 21], [43, 22], [23, 11], [36, 12]]) {
    c.ellipse(x, y, 7.6, 6.6, INK);
    c.ellipse(x, y, 6.6, 5.6, wood[2]);
    c.ellipse(x, y, 5, 4.2, wood[5]);
    c.ellipse(x, y, 3, 2.4, wood[4]);
    c.ellipse(x, y, 1.2, 1, wood[2]);
  }
  c.outline(INK);
  return c;
}

function stump(): Canvas {
  const c = new Canvas(44, 36);
  c.rect(8, 18, 24, 13, (x) => wood[x < 14 ? 4 : x < 24 ? 3 : 2]);
  c.ellipse(20, 31, 14, 3, wood[2]);
  c.ellipse(20, 18, 12, 5, wood[5]); c.ellipse(20, 18, 8, 3, wood[4]); c.ellipse(20, 18, 3, 1.4, wood[3]);
  c.line(22, 15, 38, 4, wood[3], 2);
  c.polygon([[16, 11], [23, 10], [25, 17], [18, 19]], stone[3]);
  c.line(17, 12, 19, 18, stone[4]);
  c.outline(INK);
  return c;
}

function bench(): Canvas {
  const c = new Canvas(54, 34);
  for (const x of [7, 42]) c.rect(x, 20, 4, 12, wood[1]);
  c.rect(5, 6, 44, 4, "#8a4f2c"); c.rect(5, 6, 44, 1, "#b67646");
  c.rect(5, 12, 44, 4, "#8a4f2c"); c.rect(5, 12, 44, 1, "#b67646");
  for (const x of [6, 25, 44]) c.rect(x, 3, 3, 18, "#6b381d");
  c.rect(2, 19, 50, 6, "#8a4f2c"); c.rect(2, 19, 50, 2, "#b67646");
  c.outline(INK);
  return c;
}

function signpost(): Canvas {
  const c = new Canvas(46, 50);
  c.rect(21, 6, 5, 42, (x) => (x < 23 ? wood[4] : wood[2]));
  c.polygon([[8, 9], [40, 9], [40, 20], [8, 20], [2, 14]], wood[4]);
  c.line(8, 20, 40, 20, wood[2]);
  c.rect(13, 13, 8, 1, wood[1]); c.rect(24, 13, 11, 1, wood[1]); c.rect(13, 16, 17, 1, wood[1]);
  c.outline(INK);
  return c;
}

export const smallImages = (): Record<string, Canvas> => ({
  lamp: lamp(),
  "stall-apples": stall(["#8f2a1e", "#c8432e", "#e2694a"], "apples"),
  "stall-bread": stall(["#24565e", "#3b7f84", "#62a5a2"], "bread"),
  well: well(),
  "notice-board": noticeBoard(),
  fence: fence(),
  barrel: barrel(),
  crate: crate(),
  "log-pile": logPile(),
  stump: stump(),
  bench: bench(),
  signpost: signpost(),
});
