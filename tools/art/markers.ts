import { Canvas } from "./canvas.ts";
import { INK, stone, tile } from "./palette.ts";

const S = 38;

function star(c: Canvas, cx: number, cy: number, r: number, colors: string[]): void {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.sqrt(Math.abs(x) / r) + Math.sqrt(Math.abs(y) / r);
    if (d > 1.04) continue;
    c.set(cx + x, cy + y, d > 0.86 ? colors[0] : x + y < 0 ? colors[2] : colors[1]);
  }
}

/** The square stone set into the path at each stage. */
function plate(colors: string[], ring: string[]): Canvas {
  const c = new Canvas(S, S);
  c.box(2, 2, S - 4, S - 4, (x, y) => {
    const edge = Math.min(x - 2, y - 2, S - 3 - x, S - 3 - y);
    return edge < 2 ? ring[1] : edge < 3 ? ring[0] : (Math.floor(x / 5) + Math.floor(y / 5)) % 3 === 0 ? ring[2] : ring[1];
  }, INK);
  star(c, 19, 19, 13, colors);
  return c;
}

const starRows = ["....X....", "....X....", "...XXX...", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "..XXXXX..", ".XXX.XXX.", ".X.....X."];

function smallStar(fill: string, light: string): Canvas {
  const c = new Canvas(13, 13);
  c.rows(2, 2, starRows, { X: fill });
  c.rect(6, 3, 1, 3, light); c.rect(4, 5, 3, 1, light);
  c.outline(INK);
  return c;
}

function lock(): Canvas {
  const c = new Canvas(18, 20);
  c.rows(5, 2, [".XXXXXX.", "XX....XX", "X......X", "X......X", "X......X", "X......X"], { X: stone[3] });
  c.rect(3, 8, 12, 9, (x, y) => (y === 8 ? "#f6d576" : x > 11 ? "#b9792a" : "#e0a63e"));
  c.rect(8, 11, 2, 3, INK);
  c.outline(INK);
  return c;
}

function arrow(): Canvas {
  const c = new Canvas(20, 18);
  c.rows(3, 2, ["....XXXXXX....", "....XXXXXX....", "....XXXXXX....", "....XXXXXX....", "XXXXXXXXXXXXXX", ".XXXXXXXXXXXX.", "..XXXXXXXXXX..", "...XXXXXXXX...", "....XXXXXX....", ".....XXXX.....", "......XX......"], { X: "#f0b63c" });
  c.rect(7, 2, 2, 6, "#fdf0a8");
  c.outline(INK);
  return c;
}

const small = (rows: string[], palette: Record<string, string>): Canvas => {
  const c = new Canvas(Math.max(...rows.map((r) => r.length)), rows.length);
  c.rows(0, 0, rows, palette);
  return c;
};

function coin(): Canvas {
  const c = new Canvas(14, 14);
  c.ellipse(6.5, 6.5, 5.4, 5.4, "#e0a63e"); c.ellipse(6, 6, 4, 4, "#f6d576"); c.rect(6, 4, 2, 6, "#b9792a");
  c.outline(INK);
  return c;
}

function raindrop(): Canvas {
  const c = new Canvas(4, 12);
  for (let y = 0; y < 12; y++) c.set(3 - Math.floor(y / 4), y, y < 5 ? "#a9ccd8" : "#dff0f5");
  return c;
}

/** Covers a place on the world map until it can be visited. */
function clouds(): Canvas {
  const c = new Canvas(112, 84);
  const puffs = [[30, 34, 22, 15], [58, 26, 26, 18], [84, 36, 20, 14], [22, 54, 19, 12], [50, 52, 28, 17], [82, 58, 24, 14], [56, 66, 26, 11]];
  for (const [x, y, rx, ry] of puffs) c.ellipse(x, y + 3, rx, ry, "#b9cdd2");
  for (const [x, y, rx, ry] of puffs) c.ellipse(x, y, rx, ry, "#dfeaea");
  for (const [x, y, rx, ry] of puffs) c.ellipse(x - 3, y - 4, rx * 0.72, ry * 0.62, "#f8fbf8");
  c.outline("#8fb0b8");
  return c;
}

export const markerImages = (): Record<string, Canvas> => ({
  "stage-current": plate(["#b9792a", "#f0b63c", "#fdf0a8"], [tile[0], tile[2], tile[4]]),
  "stage-completed": plate(["#3c5b25", "#8bb04a", "#d3e08a"], [tile[0], tile[2], tile[4]]),
  "stage-locked": plate([stone[0], stone[1], stone[2]], [stone[0], stone[2], stone[3]]),
  "star-full": smallStar("#f0b63c", "#fdf0a8"),
  "star-empty": smallStar("#7b756c", "#9b948a"),
  lock: lock(),
  arrow: arrow(),
  coin: coin(),
  clouds: clouds(),
  leaf: small([".XX.", "XXx.", "Xx.."], { X: "#e3b13f", x: "#b9792a" }),
  "bird-1": small(["XX.....XX", ".XXX.XXX.", "...XXX...", "....X...."], { X: "#fff8e8" }),
  "bird-2": small(["...XXX...", ".XXXXXXX.", "XX..X..XX", "........."], { X: "#fff8e8" }),
  petal: small([".XX", "XXx", ".x."], { X: "#f6cfe2", x: "#d892bb" }),
  smoke: small(["..XXXX..", ".XXXXXX.", "XXXXXXXX", "XXXXXXXX", ".XXXXXX.", "..XXX..."], { X: "#f1ece2" }),
  raindrop: raindrop(),
  splash: small([".X...X.", "..XXX.."], { X: "#e4f2f4" }),
  glint: small(["XXXXXXXX"], { X: "#cfe9e0" }),
});
