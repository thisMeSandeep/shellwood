// Positions for the Mines map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "mine-df": { x: 306, y: 640 },
  "mine-du": { x: 330, y: 420 },
  "mine-free": { x: 540, y: 452 },
  "mine-gzip": { x: 590, y: 668 },
  "mine-open": { x: 800, y: 668 },
  "mine-pack": { x: 1040, y: 590 },
  "mine-room": { x: 850, y: 428 },
};

/** How far a point is from the island: more than 0 is water. */
export function seaDepth(x: number, y: number): number {
  const a = Math.atan2(y - 430, x - 660), wave = 1 + Math.sin(a * 5 + 1) * 0.025 + Math.sin(a * 11) * 0.014;
  return (Math.pow(Math.pow(Math.abs((x - 660) / 524), 3) + Math.pow(Math.abs((y - 430) / 338), 3), 1 / 3) / wave - 1) * 330;
}

/** The foot of the mountain, and its height. The mountain stands in the north of the island. */
export const mountainFoot = (x: number) => 344 + Math.sin(x / 74) * 7 + Math.sin(x / 23) * 3;
export const mountainHeight = (x: number) => Math.max(0, Math.min(1, (x - 214) / 90, (1120 - x) / 90)) * (128 + Math.sin(x / 61 + 1) * 16 + Math.sin(x / 27) * 8);

const at = (image: string, ...points: [number, number][]): MapObject[] => points.map(([x, y]) => ({ image, x, y }));
const slow = (...names: string[]) => names.flatMap((name) => [name, name, name]);

/** Crystals are grey until the lift works. */
const crystals = (name: string, ...points: [number, number][]): MapObject[] => points.flatMap(([x, y], i) => [
  { image: `${name}-dull`, x, y, until: "mine-room" },
  { image: `${name}-1`, frames: i % 2 ? slow(`${name}-1`, `${name}-2`) : slow(`${name}-2`, `${name}-1`), x, y, from: "mine-room" },
]);
const teal: [number, number][] = [[470, 214], [688, 560], [1116, 398], [446, 388]], pink: [number, number][] = [[660, 200], [1010, 196], [930, 726], [420, 560]];

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "space-board", x: 306, y: 592, until: "mine-df" },
  { image: "space-board-1", frames: slow("space-board-1", "space-board-2"), x: 306, y: 592, from: "mine-df" },
  { image: "tunnel", x: 330, y: 366, until: "mine-du" },
  { image: "tunnel-1", frames: slow("tunnel-1", "tunnel-2"), x: 330, y: 366, from: "mine-du" },
  { image: "drill", x: 552, y: 390, until: "mine-free" },
  { image: "drill-1", frames: ["drill-1", "drill-2", "drill-3"], x: 552, y: 390, from: "mine-free" },
  { image: "coal-press", x: 590, y: 622, until: "mine-gzip" },
  { image: "coal-press-1", frames: ["coal-press-1", "coal-press-1", "coal-press-2", "coal-press-3", "coal-press-3", "coal-press-2"], x: 590, y: 622, from: "mine-gzip" },
  { image: "old-chest", x: 800, y: 620, until: "mine-open" },
  { image: "old-chest-1", frames: slow("old-chest-1", "old-chest-2"), x: 800, y: 620, from: "mine-open" },
  { image: "mine-cart", x: 1040, y: 540, until: "mine-pack" },
  { image: "mine-cart-full", x: 1040, y: 540, from: "mine-pack" },
  { image: "mine-lift", x: 850, y: 380, until: "mine-room" },
  { image: "mine-lift-1", frames: ["mine-lift-1", "mine-lift-2", "mine-lift-3", "mine-lift-4"], x: 850, y: 380, from: "mine-room" },
  ...crystals("crystal-teal", ...teal), ...crystals("crystal-pink", ...pink),
  // Always there
  { image: "sailboat-1", frames: slow("sailboat-1", "sailboat-1", "sailboat-2", "sailboat-2"), x: 112, y: 780 },
  ...at("rowboat", [92, 598]), ...at("lamp", [236, 692], [430, 684], [700, 700], [930, 690], [440, 466], [700, 444], [1000, 462]),
  ...at("coal", [500, 610], [676, 616]), ...at("crate", [396, 604], [900, 612]), ...at("barrel", [218, 604], [240, 402], [676, 386]), ...at("anchor", [250, 736]),
  ...at("tree-pine", [250, 250], [560, 150], [820, 132], [1130, 326], [932, 590]), ...at("birch-pine", [400, 170], [920, 150], [1134, 640], [392, 766]),
  ...at("birch-gold", [180, 560], [724, 590]), ...at("tree-gold", [1166, 560]),
  ...at("bush-pine", [560, 752], [650, 746], [860, 752], [990, 706], [400, 496], [650, 480], [214, 470], [840, 520], [1040, 676]), ...at("bush-flower", [500, 736], [484, 530], [270, 480], [760, 744], [760, 486], [1090, 480]),
];

export const minesLayout: Layout = {
  ground: "mines-ground",
  entrance: [{ x: 74, y: 650 }, { x: 170, y: 650 }],
  stagePositions,
  pathCorners: {
    "mine-df": [],
    "mine-du": [{ x: 380, y: 600 }, { x: 330, y: 500 }],
    "mine-free": [{ x: 420, y: 436 }],
    "mine-gzip": [{ x: 590, y: 500 }, { x: 480, y: 580 }, { x: 500, y: 656 }],
    "mine-open": [],
    "mine-pack": [{ x: 940, y: 650 }],
    "mine-room": [{ x: 1064, y: 500 }, { x: 960, y: 450 }],
  },
  exitPath: [{ x: 850, y: 428 }, { x: 850, y: 404 }, { x: 850, y: 384 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
    { x: 306, y: 540, radius: 56, from: "mine-df" },
    { x: 330, y: 320, radius: 84, from: "mine-du" },
    { x: 540, y: 340, radius: 60, from: "mine-free" },
    { x: 590, y: 570, radius: 66, from: "mine-gzip" },
    { x: 800, y: 584, radius: 60, from: "mine-open" },
    { x: 1040, y: 510, radius: 50, from: "mine-pack" },
    { x: 850, y: 320, radius: 110, from: "mine-room" }, { x: 850, y: 130, radius: 80, from: "mine-room" },
    ...[...teal, ...pink].map(([x, y]) => ({ x, y: y - 18, radius: 62, from: "mine-room" })),
  ],
  chimneys: [{ x: 640, y: 526, from: "mine-gzip" }],
  glints: Array.from({ length: 160 }, (_, i) => ({ x: 10 + ((i * 197) % 1260), y: 10 + ((i * 83) % 780) })).filter((p) => seaDepth(p.x, p.y) > 30).slice(0, 44),
};
