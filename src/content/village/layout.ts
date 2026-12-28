// Positions for the Village map, in art pixels. The art builder and the game both read this file,
// so the drawn path and the walking route can never disagree.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "nav-pwd": { x: 200, y: 668 },
  "nav-ls": { x: 430, y: 575 },
  "nav-cd": { x: 690, y: 645 },
  "nav-parent": { x: 900, y: 515 },
  "nav-letter": { x: 1070, y: 372 },
};

const entrance: Point[] = [{ x: -30, y: 704 }, { x: 90, y: 690 }];

const pathCorners: Record<string, Point[]> = {
  "nav-pwd": [],
  "nav-ls": [{ x: 300, y: 662 }, { x: 368, y: 612 }],
  "nav-cd": [{ x: 505, y: 575 }, { x: 590, y: 622 }],
  "nav-parent": [{ x: 795, y: 640 }, { x: 878, y: 590 }],
  "nav-letter": [{ x: 912, y: 440 }, { x: 975, y: 384 }],
};

/** The road to the next place. It joins the main path near the well. */
const exitPath: Point[] = [
  { x: 911, y: 446 }, { x: 880, y: 372 }, { x: 800, y: 320 }, { x: 762, y: 262 }, { x: 760, y: 190 },
];

const objects: MapObject[] = [
  { image: "cottage", x: 190, y: 622 },
  { image: "cabin", x: 372, y: 432 },
  { image: "oak", x: 578, y: 508 },
  { image: "notice-board", x: 432, y: 546 },
  { image: "stall-apples", x: 650, y: 612 },
  { image: "stall-bread", x: 742, y: 612 },
  { image: "well", x: 975, y: 528 },
  { image: "hall", x: 1075, y: 334 },
  { image: "bench", x: 800, y: 585 },
  { image: "log-pile", x: 482, y: 428 },
  { image: "stump", x: 268, y: 470 },
  { image: "barrel", x: 296, y: 616 },
  { image: "barrel", x: 1200, y: 340 },
  { image: "crate", x: 1216, y: 350 },
  { image: "signpost", x: 858, y: 330 },
  { image: "lamp", x: 122, y: 668 },
  { image: "lamp", x: 352, y: 590 },
  { image: "lamp", x: 594, y: 598 },
  { image: "lamp", x: 852, y: 566 },
  { image: "lamp", x: 942, y: 372 },
  { image: "lamp", x: 1150, y: 372 },
  { image: "lamp", x: 724, y: 262 },
  { image: "fence", x: 1040, y: 640 },
  { image: "fence", x: 1136, y: 640 },
  { image: "fence", x: 1040, y: 752 },
  { image: "fence", x: 1136, y: 752 },
  { image: "fence", x: 60, y: 768 },
  { image: "fence", x: 156, y: 768 },
  { image: "birch-green", x: 52, y: 448 },
  { image: "birch-gold", x: 108, y: 392 },
  { image: "birch-green", x: 246, y: 362 },
  { image: "birch-gold", x: 700, y: 440 },
  { image: "birch-green", x: 1236, y: 566 },
  { image: "birch-gold", x: 1180, y: 520 },
  { image: "birch-green", x: 910, y: 790 },
  { image: "birch-gold", x: 980, y: 846 },
  { image: "birch-green", x: 340, y: 800 },
  { image: "tree-green", x: 1240, y: 240 },
  { image: "tree-gold", x: 938, y: 236 },
  { image: "tree-green", x: 500, y: 778 },
  { image: "tree-gold", x: 596, y: 836 },
  { image: "tree-green", x: 1238, y: 800 },
  { image: "tree-gold", x: 24, y: 620 },
  { image: "tree-green", x: 806, y: 500 },
  { image: "tree-gold", x: 250, y: 850 },
  { image: "bush-green", x: 88, y: 626 },
  { image: "bush-flower", x: 300, y: 560 },
  { image: "bush-gold", x: 490, y: 520 },
  { image: "bush-green", x: 660, y: 500 },
  { image: "bush-flower", x: 962, y: 336 },
  { image: "bush-flower", x: 1190, y: 324 },
  { image: "bush-gold", x: 1050, y: 560 },
  { image: "bush-green", x: 1010, y: 566 },
  { image: "bush-green", x: 780, y: 740 },
  { image: "bush-flower", x: 700, y: 722 },
  { image: "bush-gold", x: 430, y: 700 },
  { image: "bush-green", x: 160, y: 300 },
  { image: "bush-gold", x: 560, y: 290 },
  { image: "bush-green", x: 640, y: 270 },
  { image: "bush-green", x: 846, y: 250 },
  { image: "bush-green", x: 22, y: 770 },
];

/** Places that glow at night. */
const lamps = [
  ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
  // House windows
  { x: 146, y: 588, radius: 34 }, { x: 234, y: 588, radius: 34 }, { x: 190, y: 540, radius: 30 },
  { x: 334, y: 402, radius: 30 }, { x: 410, y: 402, radius: 30 },
  { x: 1015, y: 296, radius: 38 }, { x: 1135, y: 296, radius: 38 }, { x: 1075, y: 232, radius: 36 },
  { x: 650, y: 580, radius: 44 }, { x: 742, y: 580, radius: 44 },
];

const chimneys: Point[] = [{ x: 246, y: 446 }, { x: 420, y: 284 }];

/** Lower edge of the lake at a given x. */
export function shoreline(x: number): number {
  const base = 236 - x * 0.06 + Math.sin(x / 62) * 16 + Math.sin(x / 23) * 5;
  return x > 800 ? base - (x - 800) * 2.1 : base;
}

const glints = Array.from({ length: 34 }, (_, i) => {
  const x = (i * 197) % 880;
  return { x, y: 14 + ((i * 61) % Math.max(20, shoreline(x) - 40)) };
}).filter((p) => Math.abs(p.x - 760) > 40 && p.y < shoreline(p.x) - 18);

export const villageLayout: Layout = { ground: "village", entrance, stagePositions, pathCorners, exitPath, objects, lamps, chimneys, glints };
