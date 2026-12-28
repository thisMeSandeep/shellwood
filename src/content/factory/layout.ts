// Positions for the Factory map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "fac-echo": { x: 170, y: 640 },
  "fac-pipe": { x: 370, y: 560 },
  "fac-count": { x: 560, y: 650 },
  "fac-history": { x: 674, y: 698 },
  "fac-sort": { x: 790, y: 690 },
  "fac-uniq": { x: 960, y: 604 },
  "fac-cut": { x: 802, y: 490 },
  "fac-errors": { x: 960, y: 404 },
  "fac-best": { x: 1130, y: 330 },
};

/** The railway behind the platform. */
export const rails = { y: 236, from: 800 };

const twice = (...names: string[]) => names.flatMap((name) => [name, name]);

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "label-house", x: 170, y: 590, until: "fac-echo" },
  { image: "label-house-open", x: 170, y: 590, from: "fac-echo" },
  { image: "pipes", x: 370, y: 512, until: "fac-pipe" },
  { image: "pipes-1", frames: twice("pipes-1", "pipes-2", "pipes-3"), x: 370, y: 512, from: "fac-pipe" },
  { image: "counter", x: 560, y: 606, until: "fac-count" },
  { image: "counter-1", frames: ["counter-1", "counter-2", "counter-3"].flatMap((name) => Array<string>(8).fill(name)), x: 560, y: 606, from: "fac-count" },
  { image: "stamper", x: 655, y: 652, until: "fac-history" },
  { image: "stamper-1", frames: ["stamper-1", "stamper-1", "stamper-2", "stamper-3", "stamper-3", "stamper-2"], x: 655, y: 652, from: "fac-history" },
  { image: "boxes-messy", x: 790, y: 650, until: "fac-sort" },
  { image: "boxes-sorted", x: 790, y: 650, from: "fac-sort" },
  { image: "belt", x: 1086, y: 600, until: "fac-uniq" },
  { image: "belt-1", frames: twice("belt-1", "belt-2", "belt-3", "belt-4", "belt-5", "belt-6"), x: 1086, y: 600, from: "fac-uniq" },
  { image: "cutter", x: 700, y: 500, until: "fac-cut" },
  { image: "cutter-1", frames: twice("cutter-1", "cutter-2", "cutter-3", "cutter-2"), x: 700, y: 500, from: "fac-cut" },
  { image: "washer-broken-1", frames: ["washer-broken-1", "washer-broken-1", "washer-broken-1", "washer-broken-2", "washer-broken-1", "washer-broken-2"], x: 960, y: 354, until: "fac-errors" },
  { image: "washer-1", frames: twice("washer-1", "washer-2", "washer-3"), x: 960, y: 354, from: "fac-errors" },
  { image: "factory", x: 500, y: 400, until: "fac-count" },
  { image: "factory-half", x: 500, y: 400, from: "fac-count", until: "fac-best" },
  { image: "factory-lit-1", frames: twice("factory-lit-1", "factory-lit-2"), x: 500, y: 400, from: "fac-best" },
  { image: "train", x: 1070, y: 240, until: "fac-best" },
  { image: "train-full", x: 1070, y: 240, from: "fac-best" },
  { image: "signal-red", x: 1262, y: 262, until: "fac-best" },
  { image: "signal-green", x: 1262, y: 262, from: "fac-best" },
  ...[[566, 470], [390, 654], [1150, 470], [684, 782]].map(([x, y]) => ({ image: "festival-lanterns", x, y, from: "fac-best" })),
  // Always there
  { image: "lamp", x: 276, y: 582 }, { image: "lamp", x: 470, y: 690 }, { image: "lamp", x: 604, y: 744 }, { image: "lamp", x: 900, y: 460 }, { image: "lamp", x: 1040, y: 460 }, { image: "lamp", x: 1200, y: 356 }, { image: "lamp", x: 76, y: 610 },
  { image: "coal", x: 836, y: 372 }, { image: "crate", x: 238, y: 410 }, { image: "crate", x: 262, y: 420 }, { image: "barrel", x: 748, y: 402 }, { image: "barrel", x: 770, y: 410 },
  { image: "crate", x: 1130, y: 640 }, { image: "barrel", x: 470, y: 528 }, { image: "signpost", x: 92, y: 700 },
  { image: "bench", x: 1060, y: 684 }, { image: "bench", x: 330, y: 690 },
  { image: "fence", x: 290, y: 760 }, { image: "fence", x: 386, y: 760 }, { image: "fence", x: 482, y: 760 }, { image: "fence", x: 578, y: 760 },
  { image: "tree-green", x: 60, y: 160 }, { image: "tree-red", x: 170, y: 130 }, { image: "birch-green", x: 236, y: 220 }, { image: "tree-green", x: 120, y: 290 }, { image: "tree-red", x: 44, y: 400 },
  { image: "birch-gold", x: 200, y: 370 }, { image: "tree-green", x: 40, y: 530 }, { image: "tree-green", x: 260, y: 110 }, { image: "birch-green", x: 100, y: 470 },
  { image: "tree-red", x: 780, y: 180 }, { image: "tree-green", x: 830, y: 120 }, { image: "tree-green", x: 960, y: 128 }, { image: "birch-gold", x: 1050, y: 140 }, { image: "tree-red", x: 1130, y: 120 }, { image: "tree-green", x: 1230, y: 146 }, { image: "birch-green", x: 740, y: 110 }, { image: "tree-green", x: 640, y: 90 },
  { image: "tree-red", x: 350, y: 186 }, { image: "tree-green", x: 430, y: 140 }, { image: "birch-green", x: 508, y: 190 }, { image: "tree-green", x: 520, y: 70 }, { image: "birch-gold", x: 360, y: 60 },
  { image: "tree-green", x: 1250, y: 470 }, { image: "tree-red", x: 1230, y: 690 }, { image: "tree-green", x: 1130, y: 780 }, { image: "birch-green", x: 1010, y: 790 }, { image: "tree-green", x: 900, y: 804 }, { image: "tree-red", x: 802, y: 830 },
  { image: "tree-green", x: 60, y: 810 }, { image: "birch-gold", x: 180, y: 790 }, { image: "tree-green", x: 540, y: 846 }, { image: "birch-green", x: 1262, y: 800 },
  { image: "bush-green", x: 150, y: 420 }, { image: "bush-red", x: 1190, y: 440 }, { image: "bush-green", x: 850, y: 300 }, { image: "bush-red", x: 220, y: 740 }, { image: "bush-green", x: 1160, y: 660 }, { image: "bush-green", x: 540, y: 780 }, { image: "bush-red", x: 960, y: 716 },
];

export const factoryLayout: Layout = {
  ground: "factory-ground",
  entrance: [{ x: -30, y: 664 }, { x: 60, y: 660 }],
  stagePositions,
  pathCorners: {
    "fac-echo": [],
    "fac-pipe": [{ x: 270, y: 612 }],
    "fac-count": [{ x: 464, y: 584 }],
    "fac-history": [],
    "fac-sort": [],
    "fac-uniq": [{ x: 920, y: 676 }],
    "fac-cut": [{ x: 920, y: 526 }],
    "fac-errors": [{ x: 790, y: 430 }, { x: 870, y: 406 }],
    "fac-best": [{ x: 1066, y: 396 }],
  },
  exitPath: [{ x: 1130, y: 330 }, { x: 1176, y: 300 }, { x: 1230, y: 294 }, { x: 1310, y: 292 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
    { x: 170, y: 556, radius: 60, from: "fac-echo" },
    { x: 370, y: 452, radius: 50, from: "fac-pipe" },
    { x: 560, y: 552, radius: 44, from: "fac-count" },
    { x: 655, y: 604, radius: 46, from: "fac-history" },
    ...[330, 390].map((x) => ({ x, y: 350, radius: 60, from: "fac-count" })),
    ...[610, 670].map((x) => ({ x, y: 350, radius: 60, from: "fac-best" })),
    { x: 500, y: 364, radius: 96, from: "fac-best" },
    { x: 960, y: 310, radius: 50, from: "fac-errors" },
    { x: 1229, y: 194, radius: 70, from: "fac-best" },
    ...objects.filter((o) => o.image === "festival-lanterns").map((o) => ({ x: o.x, y: o.y - 40, radius: 92, from: "fac-best" })),
  ],
  chimneys: [{ x: 574, y: 82, from: "fac-count" }, { x: 638, y: 104, from: "fac-best" }, { x: 1201, y: 158, from: "fac-best" }],
  glints: [],
};
