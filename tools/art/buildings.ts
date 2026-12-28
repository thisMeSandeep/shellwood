import { Canvas, hash } from "./canvas.ts";
import { INK, brick, bush, orangeRoof, paleStone, plaster, slateRoof, stone, tealRoof, window, wood } from "./palette.ts";
import { flower, foliage } from "./nature.ts";

export interface House {
  half: number; // half the roof width
  depth: number; // roof length going away from the viewer
  rise: number; // height of the gable triangle
  wall: number; // wall height below the roof edge
  roof: string[];
  walls: "plaster" | "planks" | "stone" | "brick";
  chimney?: number;
}

export function glowingWindow(c: Canvas, x: number, y: number, w: number, h: number, box = true, lit = true): void {
  const panes = lit ? window : ["#3b4650", "#4d5b66", "#5f707b", "#7d8f98"];
  c.box(x - 2, y - 2, w + 4, h + 4, wood[3], INK);
  c.rect(x, y, w, h, (px, py) => panes[py - y < h * 0.3 ? 3 : px - x < w * 0.5 ? 2 : 1]);
  c.rect(x + Math.floor(w / 2), y, 1, h, wood[1]);
  c.rect(x, y + Math.floor(h / 2), w, 1, wood[1]);
  if (!box) return;
  c.box(x - 4, y + h + 1, w + 8, 6, wood[3], INK);
  foliage(c, [{ x: x + w * 0.25, y: y + h - 1, r: 5 }, { x: x + w * 0.8, y: y + h - 1, r: 5 }], bush, x, 0.16);
  for (let i = 0; i < 4; i++) flower(c, x + i * (w / 3), y + h - 2 + (i % 2) * 2, i % 2 ? "#f3ecff" : "#a9a0e8");
}

/** Large pale blocks. */
export function stoneWall(x: number, y: number, shadow = false): string {
  const row = Math.floor(y / 8), column = Math.floor((x + (row % 2) * 7) / 14);
  if (y % 8 === 0 || (x + (row % 2) * 7) % 14 === 0) return paleStone[shadow ? 0 : 1];
  return paleStone[(shadow ? 1 : 3) - (hash(column, row, 9) > 0.78 ? 1 : 0) + (!shadow && hash(column, row, 10) > 0.86 ? 1 : 0)];
}

export function brickWall(x: number, y: number, shadow = false): string {
  const row = Math.floor(y / 5), at = x + (row % 2) * 5;
  if (y % 5 === 0 || at % 10 === 0) return brick[shadow ? 0 : 1];
  const tone = hash(Math.floor(at / 10), row, 14);
  return brick[(shadow ? 1 : 2) + (tone > 0.72 ? 1 : 0)];
}

export function door(c: Canvas, cx: number, base: number, w: number, h: number): void {
  const x0 = Math.round(cx - w / 2);
  for (let y = base - h; y < base; y++) for (let x = x0 - 3; x < x0 + w + 3; x++) {
    const arch = (px: number, r: number) => base - h + r - Math.sqrt(Math.max(0, r * r - (px - cx + 0.5) ** 2));
    if (y >= arch(x, w / 2 + 3) - 3 && (x < x0 || x >= x0 + w || y < arch(x, w / 2))) {
      c.set(x, y, stone[hash(Math.floor(x / 4), Math.floor(y / 5), 2) > 0.5 ? 3 : 2]);
    } else if (y >= arch(x, w / 2) && x >= x0 && x < x0 + w) {
      c.set(x, y, (x - x0) % 5 === 0 ? wood[0] : wood[x < cx ? 2 : 1]);
    }
  }
  c.rect(x0 + 1, base - h * 0.62, w * 0.55, 2, stone[1]);
  c.rect(x0 + 1, base - h * 0.25, w * 0.55, 2, stone[1]);
  c.ellipse(x0 + w - 4, base - h * 0.42, 1.4, 1.4, window[1]);
}

/** A house seen from the front and slightly above, so both roof slopes are visible. */
export function house(o: House): Canvas {
  const top = 22;
  const width = o.half * 2 + 8;
  const c = new Canvas(width, top + o.depth + o.rise + o.wall + 6);
  const cx = Math.floor(width / 2);
  const apex = top + o.depth;
  const eave = apex + o.rise;
  const base = eave + o.wall;
  const edge = (x: number) => apex + (Math.abs(x - cx) / o.half) * o.rise;
  const inner = o.half - 9;

  // Front wall
  for (let x = cx - inner; x <= cx + inner; x++) for (let y = Math.round(edge(x)); y < base; y++) {
    const shadow = y < edge(x) + 9;
    let color: string;
    if (y > base - 8) color = stone[hash(Math.floor(x / 9 + (y > base - 4 ? 0.5 : 0)), y > base - 4 ? 1 : 0, 6) > 0.5 ? 2 : 3];
    else if (o.walls === "planks") color = (x - cx + 200) % 9 === 0 ? wood[1] : shadow ? wood[2] : (x - cx + 200) % 9 === 1 ? wood[5] : wood[hash(Math.floor(x / 9), 1) > 0.5 ? 4 : 3];
    else if (o.walls === "stone") color = stoneWall(x, y, shadow);
    else if (o.walls === "brick") color = brickWall(x, y, shadow);
    else color = shadow ? plaster[0] : hash(Math.floor(x / 5), Math.floor(y / 3), 8) > 0.9 ? plaster[1] : x > cx + inner * 0.55 ? plaster[2] : plaster[3];
    c.set(x, y, color);
  }
  const beam = (x: number, y: number, w: number, h: number) => c.box(x, y, w, h, (px, py) => (o.walls === "stone" || o.walls === "brick" ? paleStone : wood)[px === x + 1 || py === y + 1 ? 4 : 2], INK);
  beam(cx - inner, eave - 4, inner * 2 + 1, 7);
  beam(cx - inner, eave, 7, o.wall - 1);
  beam(cx + inner - 6, eave, 7, o.wall - 1);

  // Roof slopes with tiles
  const tileWidth = 12, tileHeight = 11;
  for (let x = cx - o.half; x <= cx + o.half; x++) {
    const left = x < cx;
    const column = Math.floor(Math.abs(x - cx) / tileWidth);
    const shift = Math.floor(hash(column, left ? 1 : 2, 13) * tileHeight);
    const lip = Math.round(hash(column, left ? 3 : 4, 13) * 3);
    const front = Math.round(edge(x)) + 5 + lip;
    for (let y = Math.round(edge(x) - o.depth); y <= front; y++) {
      const v = front - y + shift;
      const row = Math.floor(v / tileHeight);
      const k = v % tileHeight;
      const seam = Math.abs(x - cx) % tileWidth === 0;
      const tone = hash(column * 2 + (left ? 0 : 1), row, 17);
      let shade = (left ? 3 : 2) + (tone > 0.72 ? 1 : tone < 0.22 ? -1 : 0);
      if (k === 0 || seam) shade = 0;
      else if (k === 1) shade -= 1;
      else if (k === tileHeight - 1 && left) shade += 1;
      if (y >= front - 1) shade = 0;
      c.set(x, y, o.roof[Math.max(0, Math.min(4, shade))]);
    }
    // Wooden edge under the front of the roof
    if (Math.abs(x - cx) > 1) for (let k = 1; k <= 4; k++) c.set(x, front + k, k === 4 ? INK : wood[left ? 3 : 2]);
  }
  // Ridge
  c.rect(cx - 4, top, 9, o.depth + 8, (x, y) => ((y - top) % 13 === 0 ? o.roof[0] : o.roof[x < cx - 1 ? 4 : x < cx + 2 ? 3 : 1]));
  c.rect(cx - 5, top, 1, o.depth + 8, o.roof[0]);
  c.rect(cx + 5, top, 1, o.depth + 8, o.roof[0]);
  c.rect(cx - 4, apex + 8, 9, 2, INK);

  if (o.chimney) {
    const x = cx + o.chimney;
    c.box(x, 14, 18, 44, (px, py) => {
      const row = Math.floor(py / 6);
      return py % 6 === 0 || (px + (row % 2) * 4) % 8 === 0 ? stone[1] : stone[px < x + 9 ? 4 : 3];
    }, INK);
    c.box(x - 3, 8, 24, 8, stone[4], INK);
    c.box(x + 3, 4, 12, 5, stone[1], INK);
  }
  return c;
}

function cottage(): Canvas {
  const c = house({ half: 84, depth: 78, rise: 56, wall: 44, roof: orangeRoof, walls: "plaster", chimney: 46 });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  glowingWindow(c, cx - 9, base - 68, 18, 13);
  glowingWindow(c, cx - 52, base - 33, 17, 14);
  glowingWindow(c, cx + 35, base - 33, 17, 14);
  door(c, cx, base, 22, 33);
  foliage(c, [{ x: 9, y: base - 6, r: 9 }, { x: 14, y: base - 24, r: 7 }, { x: 11, y: base - 38, r: 5 }], bush, 91, 0.12);
  foliage(c, [{ x: c.width - 9, y: base - 5, r: 9 }, { x: c.width - 15, y: base - 19, r: 6 }], bush, 92, 0.12);
  c.outline(INK);
  return c;
}

function cabin(): Canvas {
  const c = house({ half: 66, depth: 62, rise: 44, wall: 36, roof: slateRoof, walls: "planks", chimney: 36 });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  glowingWindow(c, cx - 45, base - 28, 14, 12, false);
  glowingWindow(c, cx + 31, base - 28, 14, 12, false);
  door(c, cx, base, 18, 28);
  c.outline(INK);
  return c;
}

function hall(): Canvas {
  const c = house({ half: 106, depth: 84, rise: 64, wall: 62, roof: tealRoof, walls: "plaster" });
  const cx = Math.floor(c.width / 2), base = c.height - 6;
  // Round window above the door
  c.ellipse(cx, base - 92, 14, 14, INK); c.ellipse(cx, base - 92, 13, 13, wood[3]);
  c.ellipse(cx, base - 92, 10, 10, (x, y) => window[x + y < cx + base - 96 ? 3 : 2]);
  c.rect(cx - 10, base - 92, 21, 1, wood[1]); c.rect(cx, base - 102, 1, 21, wood[1]);
  for (const x of [cx - 70, cx + 48]) glowingWindow(c, x, base - 46, 22, 20);
  // Banners
  for (const x of [cx - 37, cx + 25]) {
    c.rect(x - 1, base - 56, 14, 2, window[1]);
    c.polygon([[x, base - 54], [x + 11, base - 54], [x + 11, base - 22], [x + 6, base - 28], [x, base - 22]], (px) => (px < x + 3 ? "#d9573d" : "#b83a2a"));
    c.rows(x + 3, base - 46, ["..X..", ".XXX.", "XXXXX", ".XXX.", "..X.."], { X: window[2] });
  }
  door(c, cx, base, 32, 44);
  c.rect(cx - 0.5, base - 38, 1, 38, wood[0]);
  c.box(cx - 24, base, 48, 5, stone[3], INK);
  c.outline(INK);
  return c;
}

export const buildingImages = (): Record<string, Canvas> => ({ cottage: cottage(), cabin: cabin(), hall: hall() });
