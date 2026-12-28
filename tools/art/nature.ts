import { Canvas, hash, random } from "./canvas.ts";
import { birchTrunk } from "./small.ts";
import { INK, blossom, bush, ember, gold, leaf, pine, stone, wood } from "./palette.ts";

interface Lobe { x: number; y: number; r: number }

const stamps = [
  [".XX..", "XXXX.", "XXXXX", ".XX.X"],
  ["..XX.", ".XXXX", "XXXXX", "X.XX."],
  [".XX.", "XXXX", "XXX."],
  [".X.", "XXX", "XX."],
];

/** Leaves drawn as many small clusters, lit from the upper left. */
export function foliage(c: Canvas, lobes: Lobe[], ramp: string[], seed: number, density = 0.075): void {
  const next = random(seed);
  for (const lobe of lobes) c.ellipse(lobe.x, lobe.y, lobe.r * 0.92, lobe.r * 0.8, ramp[0]);
  const clusters: { x: number; y: number; light: number; order: number }[] = [];
  for (const lobe of lobes) {
    const count = Math.round(Math.PI * lobe.r * lobe.r * density);
    for (let i = 0; i < count; i++) {
      const angle = next() * Math.PI * 2, d = Math.sqrt(next());
      const nx = Math.cos(angle) * d, ny = Math.sin(angle) * d;
      const light = 0.47 - nx * 0.24 - ny * 0.42 + (next() - 0.5) * 0.34;
      clusters.push({ x: lobe.x + nx * lobe.r, y: lobe.y + ny * lobe.r * 0.86, light, order: lobe.y + light * 22 });
    }
  }
  clusters.sort((a, b) => a.order - b.order);
  for (const cluster of clusters) {
    const shade = Math.max(0, Math.min(ramp.length - 1, Math.floor(cluster.light * ramp.length)));
    const stamp = stamps[Math.floor(next() * stamps.length)];
    const flip = next() < 0.5;
    c.rows(Math.round(cluster.x - 2), Math.round(cluster.y - 1), stamp, { X: ramp[Math.max(0, shade - 1)] }, flip);
    c.rows(Math.round(cluster.x - 2), Math.round(cluster.y - 2), stamp, { X: ramp[shade] }, flip);
  }
}

function barkTrunk(c: Canvas, cx: number, top: number, base: number, half: number): void {
  for (let y = top; y <= base; y++) {
    const t = (y - top) / (base - top);
    const flare = t > 0.72 ? ((t - 0.72) / 0.28) ** 2 * half * 1.1 : 0;
    const w = half * (0.8 + t * 0.25) + flare;
    for (let x = Math.round(cx - w); x <= cx + w; x++) {
      const u = (x - cx) / w;
      const groove = hash(Math.round(u * 5), Math.floor(y / 9), 3) > 0.62;
      const shade = u < -0.45 ? 4 : u < 0.1 ? 3 : u < 0.6 ? 2 : 1;
      c.set(x, y, wood[Math.max(0, shade - (groove ? 1 : 0))]);
    }
  }
}

export function roundTree(ramp: string[], seed: number): Canvas {
  const c = new Canvas(112, 128);
  barkTrunk(c, 56, 84, 124, 7);
  c.line(56, 92, 38, 74, wood[2], 3);
  c.line(57, 92, 76, 72, wood[1], 3);
  foliage(c, [
    { x: 56, y: 28, r: 24 }, { x: 34, y: 42, r: 24 }, { x: 78, y: 42, r: 25 },
    { x: 24, y: 64, r: 20 }, { x: 90, y: 65, r: 19 }, { x: 56, y: 56, r: 28 }, { x: 44, y: 78, r: 18 }, { x: 72, y: 78, r: 18 },
  ], ramp, seed);
  c.outline(INK);
  return c;
}

export function oak(): Canvas {
  const c = new Canvas(218, 222);
  barkTrunk(c, 109, 136, 214, 17);
  for (const [x, y] of [[80, 220], [96, 219], [126, 220], [140, 218]]) c.line(109, 202, x, y - 4, wood[2], 5);
  for (const [x, y, t] of [[62, 108, 7], [158, 106, 7], [104, 90, 7], [38, 124, 4], [182, 122, 4]]) c.line(108, 150, x, y, wood[2], t);
  foliage(c, [
    { x: 108, y: 40, r: 36 }, { x: 66, y: 56, r: 34 }, { x: 152, y: 54, r: 35 },
    { x: 36, y: 90, r: 30 }, { x: 184, y: 90, r: 29 }, { x: 108, y: 82, r: 38 },
    { x: 66, y: 112, r: 26 }, { x: 150, y: 114, r: 26 }, { x: 30, y: 118, r: 20 }, { x: 190, y: 118, r: 20 },
  ], leaf, 77, 0.07);
  c.outline(INK);
  return c;
}

export function birch(ramp: string[], seed: number): Canvas {
  const c = new Canvas(76, 138);
  birchTrunk(c, 38, 60, 134);
  foliage(c, [
    { x: 38, y: 18, r: 13 }, { x: 27, y: 33, r: 15 }, { x: 50, y: 36, r: 15 }, { x: 37, y: 48, r: 18 },
    { x: 18, y: 58, r: 13 }, { x: 58, y: 61, r: 14 }, { x: 28, y: 76, r: 15 }, { x: 49, y: 80, r: 14 }, { x: 38, y: 92, r: 10 },
  ], ramp, seed, 0.085);
  c.outline(INK);
  return c;
}

export function shrub(ramp: string[], seed: number, flowers = false): Canvas {
  const c = new Canvas(58, 40);
  foliage(c, [{ x: 28, y: 15, r: 13 }, { x: 15, y: 23, r: 12 }, { x: 43, y: 23, r: 12 }, { x: 29, y: 27, r: 12 }], ramp, seed, 0.1);
  if (flowers) {
    const next = random(seed + 5);
    for (let i = 0; i < 11; i++) flower(c, 9 + next() * 40, 10 + next() * 20, next() < 0.6 ? "#a9a0e8" : "#f3ecff");
  }
  c.outline(ramp !== bush ? INK : "#22331b");
  return c;
}

export function flower(c: Canvas, x: number, y: number, petal: string): void {
  x = Math.round(x); y = Math.round(y);
  c.set(x - 1, y, petal); c.set(x + 1, y, petal); c.set(x, y - 1, petal); c.set(x, y + 1, petal);
  c.set(x, y, "#f2c14b");
}

export function rock(c: Canvas, x: number, y: number, r: number): void {
  const rock = new Canvas(r * 2 + 6, r * 2 + 4);
  const cx = r + 2, cy = r + 1;
  rock.ellipse(cx, cy, r, r * 0.72, (px, py) => {
    const light = (cx - px) / r + ((cy - py) / r) * 1.5;
    return stone[light > 0.9 ? 4 : light > 0.1 ? 3 : light > -0.7 ? 2 : 1];
  });
  rock.outline("#4a4540");
  c.draw(rock, Math.round(x - cx), Math.round(y - cy));
}

export const natureImages = (): Record<string, Canvas> => ({
  oak: oak(),
  "tree-green": roundTree(leaf, 11),
  "tree-gold": roundTree(gold, 23),
  "birch-green": birch(leaf, 31),
  "birch-gold": birch(gold, 47),
  "tree-red": roundTree(ember, 61),
  "birch-red": birch(ember, 67),
  "bush-red": shrub(ember, 71),
  "tree-pine": roundTree(pine, 81),
  "tree-blossom": roundTree(blossom, 83),
  "birch-pine": birch(pine, 87),
  "bush-pine": shrub(pine, 89),
  "bush-green": shrub(bush, 51),
  "bush-gold": shrub(gold, 53),
  "bush-flower": shrub(bush, 57, true),
});
