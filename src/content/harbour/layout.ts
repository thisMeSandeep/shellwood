// Positions for the Harbour map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "net-name": { x: 160, y: 646 },
  "net-ping": { x: 390, y: 672 },
  "net-curl": { x: 640, y: 650 },
  "net-ssh": { x: 1030, y: 664 },
  "net-scp": { x: 790, y: 424 },
  "net-connect": { x: 370, y: 412 },
};

/** How far a point is from the land: more than 0 is water. The land has a stone quay in the north-east and a cape for the lighthouse. */
export function seaDepth(x: number, y: number): number {
  const wave = Math.sin(x / 47) * 7 + Math.sin(x / 19 + 2) * 3, side = Math.sin(y / 43) * 9 + Math.sin(y / 17) * 3;
  // Both sides are close to a corner of the land, so the corner becomes round
  const corner = (a: number, b: number, r: number) => (a > -r && b > -r ? Math.hypot(a + r, b + r) - r : Math.max(a, b));
  const west = corner(96 + wave - y, x - 566 - side, 60), quay = 384 - y;
  const cape = (Math.hypot((x - 1030) / 158, (y - 640) / 92) - 1) * 90;
  return Math.min(cape, Math.max(Math.min(west, quay), corner(x - 946 - side, y - 748 - wave, 44)));
}

const at = (image: string, ...points: [number, number][]): MapObject[] => points.map(([x, y]) => ({ image, x, y }));
const slow = (...names: string[]) => names.flatMap((name) => [name, name, name]);
const turning = Array.from({ length: 8 }, (_, i) => `lighthouse-${i + 1}`).flatMap((name) => [name, name]);

const isles: [number, number][] = [[690, 84], [1010, 120], [1216, 330]];

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "harbour-gate", x: 160, y: 598, until: "net-name" },
  { image: "harbour-gate-1", frames: slow("harbour-gate-1", "harbour-gate-2"), x: 160, y: 598, from: "net-name" },
  { image: "signal-tower", x: 390, y: 624, until: "net-ping" },
  { image: "signal-tower-1", frames: slow("signal-tower-1", "signal-tower-2", "signal-tower-3"), x: 390, y: 624, from: "net-ping" },
  { image: "weather-house", x: 640, y: 602, until: "net-curl" },
  { image: "weather-house-1", frames: slow("weather-house-1", "weather-house-2"), x: 640, y: 602, from: "net-curl" },
  { image: "lighthouse", x: 1030, y: 614, until: "net-ssh" },
  { image: "lighthouse-1", frames: turning, x: 1030, y: 614, from: "net-ssh" },
  { image: "cargo-ship-1", frames: slow("cargo-ship-1", "cargo-ship-1", "cargo-ship-2", "cargo-ship-2"), x: 800, y: 366, until: "net-scp" },
  { image: "cargo-ship-full-1", frames: slow("cargo-ship-full-1", "cargo-ship-full-1", "cargo-ship-full-2", "cargo-ship-full-2"), x: 800, y: 366, from: "net-scp" },
  { image: "harbour-hall", x: 370, y: 364, until: "net-connect" },
  { image: "harbour-hall-1", frames: slow("harbour-hall-1", "harbour-hall-2", "harbour-hall-3"), x: 370, y: 364, from: "net-connect" },
  ...isles.flatMap(([x, y]): MapObject[] => [
    { image: "isle", x, y, until: "net-connect" }, { image: "isle-1", frames: slow("isle-1", "isle-1", "isle-2"), x, y, from: "net-connect" },
  ]),
  { image: "sailboat-1", frames: slow("sailboat-1", "sailboat-1", "sailboat-2", "sailboat-2"), x: 860, y: 176, from: "net-connect" },
  { image: "sailboat-2", frames: slow("sailboat-2", "sailboat-2", "sailboat-1", "sailboat-1"), x: 1130, y: 236, from: "net-connect" },
  // Always there
  { image: "sailboat-1", frames: slow("sailboat-1", "sailboat-1", "sailboat-2", "sailboat-2"), x: 1090, y: 440 },
  { image: "sailboat-2", frames: slow("sailboat-2", "sailboat-2", "sailboat-1", "sailboat-1"), x: 1236, y: 560 },
  ...at("rowboat", [1010, 344], [1226, 706], [470, 782]),
  ...at("lamp", [270, 660], [510, 694], [770, 700], [900, 560], [660, 424], [520, 396], [240, 398], [920, 424]),
  ...at("anchor", [478, 612], [548, 376]), ...at("fish-net", [796, 620], [262, 610]), ...at("bench", [170, 402]),
  ...at("crate", [636, 392], [660, 398], [936, 612]), ...at("barrel", [610, 392], [730, 612], [912, 606]), ...at("signpost", [74, 612]),
  ...at("tree-green", [40, 250], [150, 210], [60, 400], [30, 540], [170, 330], [540, 594], [860, 590]), ...at("tree-gold", [90, 300], [300, 590]),
  ...at("birch-green", [230, 220], [492, 590], [740, 586]), ...at("birch-gold", [30, 340], [806, 596]),
  ...at("bush-green", [230, 380], [240, 520], [560, 520], [600, 490], [180, 730], [720, 726], [330, 510]), ...at("bush-flower", [500, 480], [420, 500], [620, 720], [70, 700], [760, 500], [270, 742]), ...at("bush-gold", [690, 510], [840, 490], [440, 734]),
];

export const harbourLayout: Layout = {
  ground: "harbour-ground",
  entrance: [{ x: -30, y: 640 }, { x: 60, y: 640 }],
  stagePositions,
  pathCorners: {
    "net-name": [],
    "net-ping": [{ x: 270, y: 692 }],
    "net-curl": [{ x: 510, y: 690 }],
    "net-ssh": [{ x: 760, y: 676 }, { x: 890, y: 676 }],
    "net-scp": [{ x: 960, y: 600 }, { x: 922, y: 490 }, { x: 870, y: 436 }],
    "net-connect": [{ x: 660, y: 448 }, { x: 500, y: 438 }],
  },
  exitPath: [{ x: 370, y: 412 }, { x: 370, y: 390 }, { x: 370, y: 366 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "lamp").map((o) => ({ x: o.x - 8, y: o.y - 44, radius: 78 })),
    ...[104, 216].map((x) => ({ x, y: 540, radius: 52, from: "net-name" })),
    { x: 390, y: 486, radius: 60, from: "net-ping" },
    { x: 640, y: 560, radius: 64, from: "net-curl" },
    { x: 1030, y: 392, radius: 150, from: "net-ssh" },
    { x: 800, y: 330, radius: 70, from: "net-scp" }, { x: 730, y: 330, radius: 60, from: "net-scp" },
    ...[270, 330, 410, 470].map((x) => ({ x, y: 320, radius: 58, from: "net-connect" })), { x: 370, y: 220, radius: 80, from: "net-connect" },
    ...isles.map(([x, y]) => ({ x, y: y - 20, radius: 54, from: "net-connect" })),
  ],
  chimneys: [{ x: 700, y: 496 }, { x: 281, y: 196, from: "net-connect" }],
  glints: Array.from({ length: 160 }, (_, i) => ({ x: 380 + ((i * 197) % 890), y: 20 + ((i * 83) % 760) })).filter((p) => seaDepth(p.x, p.y) > 24).slice(0, 44),
};
