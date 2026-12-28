// Positions for the Workshop map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "fs-mkdir": { x: 300, y: 452 },
  "fs-touch": { x: 446, y: 556 },
  "fs-nano": { x: 532, y: 622 },
  "fs-cp": { x: 626, y: 612 },
  "fs-mv": { x: 806, y: 548 },
  "fs-rm": { x: 944, y: 446 },
  "fs-many": { x: 872, y: 296 },
  "fs-tidy": { x: 1086, y: 250 },
};

/** Centre of the stream at a given y. */
export const streamX = (y: number): number => 118 + Math.sin(y / 74) * 20 + Math.sin(y / 31) * 5;

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "work-hall", x: 318, y: 404, until: "fs-tidy" },
  { image: "work-hall-1", frames: ["work-hall-1", "work-hall-2"], x: 318, y: 404, from: "fs-tidy" },
  { image: "shelves", x: 520, y: 506, from: "fs-mkdir", until: "fs-touch" },
  { image: "shelves-labels", x: 520, y: 506, from: "fs-touch" },
  { image: "sign-hamster", x: 548, y: 718, until: "fs-nano" },
  { image: "sign-hammer", x: 548, y: 718, from: "fs-nano" },
  { image: "handcart", x: 716, y: 676, until: "fs-cp" },
  { image: "handcart-full", x: 716, y: 676, from: "fs-cp" },
  { image: "tool-shed", x: 806, y: 506, until: "fs-mv" },
  { image: "tool-shed-tools", x: 806, y: 506, from: "fs-mv" },
  { image: "tools-ground", x: 716, y: 548, until: "fs-mv" },
  { image: "tools-ground", x: 884, y: 566, until: "fs-mv" },
  { image: "paint-room", x: 636, y: 556, until: "fs-mv" },
  { image: "paint-room-color", x: 636, y: 556, from: "fs-mv" },
  { image: "rubbish", x: 1036, y: 442, until: "fs-rm" },
  { image: "rubbish-small", x: 966, y: 502, until: "fs-rm" },
  { image: "flower-bed", x: 1036, y: 436, from: "fs-rm" },
  { image: "office", x: 846, y: 256, until: "fs-many" },
  { image: "office-plans", x: 846, y: 256, from: "fs-many", until: "fs-tidy" },
  { image: "office-lit", x: 846, y: 256, from: "fs-tidy" },
  { image: "papers", x: 948, y: 286, until: "fs-many" },
  { image: "papers", x: 780, y: 322, until: "fs-many" },
  { image: "gate-closed", x: 1110, y: 136, until: "fs-tidy" },
  { image: "gate-open", x: 1110, y: 136, from: "fs-tidy" },
  // Always there
  { image: "fence", x: 1010, y: 132 }, { image: "fence", x: 1210, y: 132 },
  { image: "lamp", x: 214, y: 414 }, { image: "lamp", x: 420, y: 462 }, { image: "lamp", x: 556, y: 578 },
  { image: "lamp", x: 902, y: 414 }, { image: "lamp", x: 976, y: 250 }, { image: "lamp", x: 1160, y: 214 },
  { image: "log-pile", x: 456, y: 400 }, { image: "log-pile", x: 196, y: 516 }, { image: "log-pile", x: 1190, y: 330 },
  { image: "stump", x: 380, y: 640 }, { image: "stump", x: 1130, y: 520 },
  { image: "barrel", x: 566, y: 552 }, { image: "crate", x: 880, y: 506 }, { image: "barrel", x: 734, y: 252 }, { image: "crate", x: 436, y: 424 },
  { image: "signpost", x: 196, y: 420 }, { image: "bench", x: 1030, y: 330 },
  { image: "tree-red", x: 44, y: 330 }, { image: "tree-gold", x: 214, y: 178 }, { image: "tree-red", x: 330, y: 172 },
  { image: "birch-gold", x: 446, y: 210 }, { image: "tree-gold", x: 540, y: 250 }, { image: "birch-red", x: 622, y: 190 },
  { image: "tree-red", x: 700, y: 180 }, { image: "tree-gold", x: 560, y: 402 }, { image: "birch-gold", x: 668, y: 380 },
  { image: "tree-gold", x: 966, y: 176 }, { image: "tree-red", x: 1230, y: 262 }, { image: "birch-gold", x: 1164, y: 430 },
  { image: "tree-red", x: 1236, y: 470 }, { image: "tree-gold", x: 1100, y: 640 }, { image: "birch-red", x: 1010, y: 640 },
  { image: "tree-red", x: 1210, y: 700 }, { image: "tree-gold", x: 890, y: 740 }, { image: "birch-gold", x: 806, y: 780 },
  { image: "tree-red", x: 622, y: 832 }, { image: "tree-gold", x: 440, y: 800 }, { image: "birch-red", x: 300, y: 700 },
  { image: "tree-gold", x: 210, y: 780 }, { image: "tree-red", x: 40, y: 640 }, { image: "birch-gold", x: 40, y: 800 },
  { image: "tree-green", x: 1050, y: 820 }, { image: "tree-gold", x: 1256, y: 90 }, { image: "tree-red", x: 60, y: 130 },
  { image: "bush-red", x: 250, y: 560 }, { image: "bush-gold", x: 440, y: 676 }, { image: "bush-red", x: 740, y: 440 },
  { image: "bush-gold", x: 1130, y: 250 }, { image: "bush-red", x: 960, y: 590 }, { image: "bush-green", x: 400, y: 250 },
  { image: "bush-gold", x: 690, y: 740 }, { image: "bush-red", x: 1140, y: 780 },
];

const shine = [[254, 350], [386, 350]];

export const workshopLayout: Layout = {
  ground: "workshop",
  entrance: [{ x: -30, y: 446 }, { x: 90, y: 446 }],
  stagePositions,
  pathCorners: {
    "fs-mkdir": [{ x: 190, y: 448 }],
    "fs-touch": [{ x: 366, y: 480 }],
    "fs-nano": [],
    "fs-cp": [],
    "fs-mv": [{ x: 724, y: 594 }],
    "fs-rm": [{ x: 886, y: 510 }],
    "fs-many": [{ x: 940, y: 368 }, { x: 880, y: 330 }],
    "fs-tidy": [{ x: 960, y: 290 }, { x: 1020, y: 276 }],
  },
  exitPath: [{ x: 1086, y: 250 }, { x: 1108, y: 200 }, { x: 1110, y: 120 }, { x: 1110, y: -20 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
    ...shine.map(([x, y]) => ({ x, y, radius: 60, from: "fs-tidy" })),
    { x: 318, y: 366, radius: 90, from: "fs-tidy" },
    { x: 806, y: 226, radius: 40, from: "fs-tidy" }, { x: 886, y: 226, radius: 40, from: "fs-tidy" },
    { x: 1078, y: 100, radius: 46, from: "fs-tidy" }, { x: 1142, y: 100, radius: 46, from: "fs-tidy" },
  ],
  chimneys: [{ x: 385, y: 213, from: "fs-tidy" }, { x: 895, y: 119, from: "fs-tidy" }],
  glints: Array.from({ length: 26 }, (_, i) => {
    const y = 14 + ((i * 131) % 770);
    return { x: streamX(y) + ((i * 7) % 24) - 12, y };
  }).filter((p) => Math.abs(p.y - 446) > 40),
};
