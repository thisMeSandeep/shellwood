import { deflateSync } from "node:zlib";

export type Rgb = [number, number, number];
export type Paint = string | ((x: number, y: number) => string | null);

const cache = new Map<string, Rgb>();
export function rgb(hex: string): Rgb {
  let c = cache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    cache.set(hex, c);
  }
  return c;
}

/** Repeatable random numbers, so the art is the same on every build. */
export function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise from 0 to 1. */
export function noise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - xi), v = ease(y - yi);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
  }

  alpha(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.data[(y * this.width + x) * 4 + 3];
  }

  set(x: number, y: number, color: string, a = 1): void {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || a <= 0) return;
    this.blend(x, y, rgb(color), a);
  }

  private blend(x: number, y: number, c: Rgb, a: number): void {
    const i = (y * this.width + x) * 4;
    const below = this.data[i + 3] / 255;
    const out = a + below * (1 - a);
    for (let k = 0; k < 3; k++) {
      this.data[i + k] = Math.round((c[k] * a + this.data[i + k] * below * (1 - a)) / out);
    }
    this.data[i + 3] = Math.round(out * 255);
  }

  private paint(x: number, y: number, p: Paint): void {
    const c = typeof p === "string" ? p : p(x, y);
    if (c) this.set(x, y, c);
  }

  rect(x: number, y: number, w: number, h: number, p: Paint): void {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.paint(x + i, y + j, p);
  }

  /** Filled box with a 1 pixel border. */
  box(x: number, y: number, w: number, h: number, p: Paint, border: string): void {
    this.rect(x, y, w, h, border);
    this.rect(x + 1, y + 1, w - 2, h - 2, p);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, p: Paint, a = 1): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
        const c = typeof p === "string" ? p : p(x, y);
        if (c) this.set(x, y, c, a);
      }
    }
  }

  polygon(points: [number, number][], p: Paint): void {
    const ys = points.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts: number[] = [];
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        if (y1 <= y !== y2 <= y) cuts.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      });
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let x = Math.round(cuts[i]); x <= Math.round(cuts[i + 1]); x++) this.paint(x, y, p);
      }
    }
  }

  line(x1: number, y1: number, x2: number, y2: number, color: string, thickness = 1): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
    for (let i = 0; i <= steps; i++) {
      const x = x1 + ((x2 - x1) * i) / steps, y = y1 + ((y2 - y1) * i) / steps;
      this.rect(x - (thickness - 1) / 2, y - (thickness - 1) / 2, thickness, thickness, color);
    }
  }

  /** Draws text art: each character is looked up in the palette, "." is empty. */
  rows(x: number, y: number, rows: string[], palette: Record<string, string>, flip = false): void {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch !== "." && palette[ch]) this.set(x + (flip ? row.length - 1 - i : i), y + j, palette[ch]);
      });
    });
  }

  /** Adds a 1 pixel outline around everything drawn so far. */
  outline(color: string): void {
    const edge: [number, number][] = [];
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (this.alpha(x, y) > 0) continue;
      if (this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1)) edge.push([x, y]);
    }
    for (const [x, y] of edge) this.set(x, y, color);
  }

  draw(other: Canvas, dx: number, dy: number, flip = false): void {
    for (let y = 0; y < other.height; y++) for (let x = 0; x < other.width; x++) {
      const i = (y * other.width + x) * 4;
      const a = other.data[i + 3] / 255;
      const tx = dx + (flip ? other.width - 1 - x : x), ty = dy + y;
      if (a === 0 || tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) continue;
      this.blend(tx, ty, [other.data[i], other.data[i + 1], other.data[i + 2]], a);
    }
  }

  toPng(): Buffer {
    const raw = Buffer.alloc((this.width * 4 + 1) * this.height);
    for (let y = 0; y < this.height; y++) {
      Buffer.from(this.data.buffer, y * this.width * 4, this.width * 4).copy(raw, y * (this.width * 4 + 1) + 1);
    }
    const header = Buffer.alloc(13);
    header.writeUInt32BE(this.width, 0);
    header.writeUInt32BE(this.height, 4);
    header.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
    ]);
  }
}

function chunk(type: string, body: Buffer): Buffer {
  const data = Buffer.concat([Buffer.from(type, "latin1"), body]);
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  const length = Buffer.alloc(4), check = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  check.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, data, check]);
}
