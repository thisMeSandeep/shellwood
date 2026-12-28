// Positions for the Power Station map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "pow-ps": { x: 150, y: 500 },
  "pow-top": { x: 340, y: 610 },
  "pow-stop": { x: 540, y: 660 },
  "pow-jobs": { x: 740, y: 580 },
  "pow-kill": { x: 566, y: 432 },
  "pow-env": { x: 706, y: 402 },
  "pow-alias": { x: 842, y: 430 },
  "pow-wheel": { x: 980, y: 436 },
};

/** The mill pond in the south-west. */
export const pond = { x: 170, y: 716, rx: 128, ry: 46 };

const at = (image: string, ...points: [number, number][]): MapObject[] => points.map(([x, y]) => ({ image, x, y }));
const turning = (name: string) => [1, 2, 3, 4, 5, 6].flatMap((n) => [`${name}-${n}`, `${name}-${n}`]);
const slow = (...names: string[]) => names.flatMap((name) => [name, name, name]);

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "control-board", x: 150, y: 452, until: "pow-ps" },
  { image: "control-board-1", frames: slow("control-board-1", "control-board-2", "control-board-3"), x: 150, y: 452, from: "pow-ps" },
  { image: "meter-high-1", frames: ["meter-high-1", "meter-high-2", "meter-high-1", "meter-high-3"], x: 340, y: 562, until: "pow-top" },
  { image: "meter-good-1", frames: slow("meter-good-1", "meter-good-1", "meter-good-2"), x: 340, y: 562, from: "pow-top" },
  { image: "bell-ringing-1", frames: ["bell-ringing-1", "bell-ringing-2", "bell-ringing-3", "bell-ringing-2"], x: 540, y: 612, until: "pow-stop" },
  { image: "bell-quiet", x: 540, y: 612, from: "pow-stop" },
  ...[[866, 676], [1080, 716]].flatMap(([x, y]): MapObject[] => [
    { image: "windmill", x, y, until: "pow-jobs" }, { image: "windmill-1", frames: turning("windmill"), x, y, from: "pow-jobs" },
  ]),
  { image: "boiler-loud-1", frames: ["boiler-loud-1", "boiler-loud-2", "boiler-loud-3"], x: 566, y: 384, until: "pow-kill" },
  { image: "boiler-calm-1", frames: slow("boiler-calm-1", "boiler-calm-2"), x: 566, y: 384, from: "pow-kill" },
  { image: "signal-lamp", x: 706, y: 366, until: "pow-env" },
  { image: "signal-lamp-1", frames: slow("signal-lamp-1", "signal-lamp-1", "signal-lamp-2"), x: 706, y: 366, from: "pow-env" },
  { image: "settings-box", x: 770, y: 378, until: "pow-alias" },
  { image: "settings-box-open-1", frames: slow("settings-box-open-1", "settings-box-open-2"), x: 770, y: 378, from: "pow-alias" },
  { image: "power-hall-1", frames: ["1", "1", "2", "1", "1", "1", "2", "2", "1", "2", "1", "1"].map((n) => `power-hall-${n}`), x: 980, y: 390, until: "pow-wheel" },
  { image: "power-hall-lit-1", frames: slow("power-hall-lit-1", "power-hall-lit-2", "power-hall-lit-3"), x: 980, y: 390, from: "pow-wheel" },
  ...[80, 240, 400, 560, 720].flatMap((x): MapObject[] => [
    { image: "power-line", x, y: 262, until: "pow-wheel" }, { image: "power-line-lit", x, y: 262, from: "pow-wheel" },
  ]),
  // Always there
  ...at("lamp", [250, 520], [440, 690], [640, 670], [680, 440], [430, 470], [1180, 480], [800, 450]),
  ...at("transformer", [1200, 384]), ...at("hay", [960, 690], [986, 700], [1170, 760], [780, 730]),
  ...at("crate", [642, 366], [660, 374]), ...at("barrel", [476, 386], [456, 392]), ...at("signpost", [70, 552]),
  ...at("bench", [330, 720], [240, 470]), ...at("fence", [560, 770], [656, 770]),
  ...at("tree-green", [40, 180], [190, 170], [330, 120], [470, 190], [620, 120], [720, 190], [60, 390], [250, 390], [1250, 330], [30, 640], [440, 800], [1240, 620], [700, 810], [340, 340], [880, 110], [1080, 100]),
  ...at("tree-gold", [110, 120], [400, 210], [560, 80], [1230, 180], [330, 800], [1180, 90]),
  ...at("birch-green", [260, 210], [540, 210], [680, 90], [1150, 60], [400, 330], [1262, 760], [780, 80], [980, 70]),
  ...at("birch-gold", [130, 250], [810, 190], [30, 780], [420, 90]),
  ...at("bush-green", [330, 400], [668, 300], [500, 720], [1230, 540], [60, 600], [830, 520]), ...at("bush-flower", [160, 380], [450, 560], [1150, 560], [640, 560], [310, 660]), ...at("bush-gold", [980, 580], [250, 330]),
];

export const powerLayout: Layout = {
  ground: "power-ground",
  entrance: [{ x: -30, y: 500 }, { x: 60, y: 500 }],
  stagePositions,
  pathCorners: {
    "pow-ps": [],
    "pow-top": [{ x: 230, y: 552 }],
    "pow-stop": [{ x: 440, y: 644 }],
    "pow-jobs": [{ x: 660, y: 636 }],
    "pow-kill": [{ x: 700, y: 506 }, { x: 610, y: 484 }],
    "pow-env": [{ x: 640, y: 404 }],
    "pow-alias": [],
    "pow-wheel": [],
  },
  exitPath: [{ x: 980, y: 436 }, { x: 1100, y: 440 }, { x: 1200, y: 436 }, { x: 1310, y: 430 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
    { x: 150, y: 410, radius: 74, from: "pow-ps" },
    { x: 340, y: 508, radius: 56, from: "pow-top" },
    { x: 540, y: 570, radius: 50, from: "pow-stop" },
    ...[[866, 642], [1080, 682]].map(([x, y]) => ({ x, y, radius: 50, from: "pow-jobs" })),
    { x: 706, y: 298, radius: 70, from: "pow-env" },
    { x: 770, y: 346, radius: 40, from: "pow-alias" },
    { x: 566, y: 358, radius: 66 },
    ...[880, 930, 1030, 1080].map((x) => ({ x, y: 340, radius: 58, from: "pow-wheel" })),
    { x: 980, y: 220, radius: 90, from: "pow-wheel" },
    ...objects.filter((o) => o.image === "power-line-lit").flatMap((o) => [-40, 40].map((dx) => ({ x: o.x + dx, y: o.y - 70, radius: 62, from: "pow-wheel" }))),
  ],
  chimneys: [{ x: 597, y: 262, from: "pow-kill" }, { x: 1108, y: 168 }],
  glints: Array.from({ length: 12 }, (_, i) => ({ x: pond.x - 90 + i * 16, y: pond.y - 18 + ((i * 23) % 36) })),
};
