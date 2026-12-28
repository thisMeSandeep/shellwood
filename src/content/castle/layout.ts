// Positions for the Castle map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "cas-read": { x: 140, y: 690 },
  "cas-run": { x: 300, y: 648 },
  "cas-who": { x: 170, y: 436 },
  "cas-number": { x: 400, y: 384 },
  "cas-owner": { x: 580, y: 434 },
  "cas-rooms": { x: 890, y: 434 },
};

/** The water in front of the castle wall. */
export const moat = { y: 556, half: 35 };

const wave = (name: string) => [1, 1, 2, 2, 3, 3, 2, 2].map((n) => `${name}-${n}`);
const at = (image: string, ...points: [number, number][]): MapObject[] => points.map(([x, y]) => ({ image, x, y }));

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "guard-post", x: 130, y: 650, until: "cas-read" },
  { image: "guard-post-lit", x: 130, y: 650, from: "cas-read" },
  { image: "gatehouse", x: 300, y: 516, until: "cas-run" },
  { image: "gatehouse-open", x: 300, y: 516, from: "cas-run" },
  { image: "drawbridge", x: 300, y: 604, from: "cas-run", flat: true },
  { image: "pigeon-house", x: 92, y: 412, until: "cas-who" },
  { image: "pigeon-house-1", frames: ["1", "1", "1", "1", "2", "1", "1", "2", "2", "1", "1", "1"].map((n) => `pigeon-house-${n}`), x: 92, y: 412, from: "cas-who" },
  { image: "chests", x: 400, y: 342, until: "cas-number" },
  { image: "chests-open", x: 400, y: 342, from: "cas-number" },
  { image: "castle-kitchen", x: 566, y: 396, until: "cas-owner" },
  { image: "castle-kitchen-lit", x: 566, y: 396, from: "cas-owner" },
  { image: "castle", x: 890, y: 400, until: "cas-rooms" },
  { image: "castle-lit-1", frames: wave("castle-lit"), x: 890, y: 400, from: "cas-rooms" },
  { image: "carpet", x: 890, y: 422, from: "cas-rooms", flat: true },
  ...[[760, 424], [1020, 424], [820, 424], [960, 424]].map(([x, y]) => ({ image: "torch-1", frames: ["torch-1", "torch-2", "torch-1", "torch-3", "torch-2", "torch-3"], x, y, from: "cas-rooms" })),
  // Always there
  ...at("castle-wall", [38, 512], [155, 512], [445, 512], [562, 512], [679, 512], [796, 512], [913, 512], [1030, 512], [1147, 512], [1264, 512]),
  ...at("stone-lamp", [60, 670], [240, 700], [370, 640], [250, 470], [700, 424], [1110, 424], [470, 474]),
  { image: "fountain-1", frames: ["fountain-1", "fountain-2", "fountain-3"], x: 760, y: 720 },
  ...at("hedge", [610, 680], [610, 776], [910, 680], [910, 776], [690, 640], [830, 640]),
  ...at("rose-bush", [660, 706], [860, 706], [660, 760], [860, 760], [1160, 420], [220, 330]),
  ...at("knight-statue", [700, 690], [820, 690]),
  ...at("bench", [700, 770], [820, 770]), ...at("target", [1060, 690], [1130, 700], [1200, 690]),
  ...at("crate", [366, 700], [392, 706]), ...at("barrel", [420, 700]), ...at("signpost", [60, 740]),
  ...at("cypress", [640, 250], [1146, 270], [700, 150], [1100, 140], [500, 300], [280, 280]),
  ...at("tree-green", [60, 150], [210, 180], [340, 130], [480, 200], [600, 120], [1210, 160], [1240, 330], [790, 70], [40, 330], [470, 740], [540, 640], [1010, 790], [1240, 640], [220, 800], [1000, 640]),
  ...at("tree-gold", [130, 240], [410, 220], [1180, 60], [540, 800], [1250, 790], [980, 60]),
  ...at("birch-green", [270, 90], [560, 210], [1270, 220], [420, 800], [130, 110]),
  ...at("birch-gold", [30, 240], [680, 60], [1200, 250], [330, 790], [480, 60]),
  ...at("bush-green", [180, 300], [330, 250], [1190, 380], [120, 780], [1090, 640]), ...at("bush-flower", [470, 330], [1070, 760], [450, 640]),
];

export const castleLayout: Layout = {
  ground: "castle-ground",
  entrance: [{ x: -30, y: 702 }, { x: 60, y: 698 }],
  stagePositions,
  pathCorners: {
    "cas-read": [],
    "cas-run": [{ x: 230, y: 672 }],
    "cas-who": [{ x: 300, y: 560 }, { x: 290, y: 482 }],
    "cas-number": [{ x: 172, y: 364 }, { x: 280, y: 350 }],
    "cas-owner": [{ x: 480, y: 414 }],
    "cas-rooms": [{ x: 730, y: 444 }],
  },
  exitPath: [{ x: 890, y: 434 }, { x: 1050, y: 440 }, { x: 1180, y: 442 }, { x: 1310, y: 428 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "stone-lamp").map((o) => ({ x: o.x, y: o.y - 38, radius: 74 })),
    { x: 104, y: 606, radius: 62, from: "cas-read" },
    ...[262, 338].map((x) => ({ x, y: 446, radius: 54, from: "cas-run" })),
    { x: 92, y: 346, radius: 48, from: "cas-who" },
    { x: 400, y: 326, radius: 74, from: "cas-number" },
    ...[532, 600].map((x) => ({ x, y: 370, radius: 50, from: "cas-owner" })),
    ...[770, 1010].map((x) => ({ x, y: 340, radius: 60, from: "cas-rooms" })),
    ...[[890, 180], [830, 240], [950, 240]].map(([x, y]) => ({ x, y, radius: 60, from: "cas-rooms" })),
    { x: 890, y: 372, radius: 96, from: "cas-rooms" },
    ...objects.filter((o) => o.image === "torch-1").map((o) => ({ x: o.x, y: o.y - 34, radius: 80, from: "cas-rooms" })),
  ],
  chimneys: [{ x: 601, y: 262, from: "cas-owner" }],
  glints: Array.from({ length: 26 }, (_, i) => ({ x: 20 + i * 49, y: moat.y - 14 + ((i * 37) % 30) })).filter((p) => Math.abs(p.x - 300) > 34),
};
