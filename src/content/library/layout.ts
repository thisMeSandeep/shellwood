// Positions for the Library map, in art pixels. The art builder and the game both read this file.
import type { Point } from "../../map/path.ts";
import type { Layout, MapObject } from "../placeTypes.ts";

export const stagePositions: Record<string, Point> = {
  "lib-cat": { x: 236, y: 612 },
  "lib-head": { x: 436, y: 690 },
  "lib-less": { x: 540, y: 706 },
  "lib-grep": { x: 640, y: 668 },
  "lib-shelves": { x: 560, y: 500 },
  "lib-find": { x: 778, y: 484 },
  "lib-man": { x: 1000, y: 470 },
  "lib-page": { x: 1128, y: 340 },
};

/** The pond in the lower right corner. */
export const pond = { x: 980, y: 668, rx: 128, ry: 54 };

const objects: MapObject[] = [
  // Things that change as the player helps
  { image: "reading-house", x: 236, y: 556, until: "lib-cat" },
  { image: "reading-house-lit", x: 236, y: 556, from: "lib-cat" },
  { image: "fountain", x: 540, y: 640, until: "lib-head" },
  { image: "fountain-1", frames: ["fountain-1", "fountain-2", "fountain-3"], x: 540, y: 640, from: "lib-head" },
  { image: "house-book", x: 548, y: 786, until: "lib-less" },
  { image: "house-book-open", x: 548, y: 786, from: "lib-less" },
  { image: "lost-box", x: 716, y: 634, until: "lib-grep" },
  { image: "lost-box-open", x: 716, y: 634, from: "lib-grep" },
  { image: "library", x: 640, y: 430, until: "lib-shelves" },
  { image: "library-half", x: 640, y: 430, from: "lib-shelves", until: "lib-page" },
  { image: "library-lit", x: 640, y: 430, from: "lib-page" },
  { image: "book-cart", x: 858, y: 436, until: "lib-find" },
  { image: "book-cart-tidy", x: 858, y: 436, from: "lib-find" },
  { image: "book-pile", x: 736, y: 548, until: "lib-find" },
  { image: "book-pile", x: 868, y: 546, until: "lib-find" },
  { image: "tower", x: 1000, y: 420, until: "lib-man" },
  { image: "tower-open", x: 1000, y: 420, from: "lib-man", until: "lib-page" },
  { image: "tower-lit-1", frames: ["tower-lit-1", "tower-lit-1", "tower-lit-2", "tower-lit-1", "tower-lit-2", "tower-lit-2"], x: 1000, y: 420, from: "lib-page" },
  { image: "book-stand", x: 1206, y: 356, until: "lib-page" },
  { image: "book-stand-lit", x: 1206, y: 356, from: "lib-page" },
  // Always there
  { image: "stone-lamp", x: 330, y: 610 }, { image: "stone-lamp", x: 150, y: 640 }, { image: "stone-lamp", x: 420, y: 640 },
  { image: "stone-lamp", x: 470, y: 470 }, { image: "stone-lamp", x: 690, y: 474 }, { image: "stone-lamp", x: 900, y: 510 }, { image: "stone-lamp", x: 1076, y: 420 },
  { image: "owl", x: 556, y: 446 }, { image: "owl", x: 724, y: 446 },
  { image: "hedge", x: 350, y: 446 }, { image: "hedge", x: 430, y: 446 }, { image: "hedge", x: 290, y: 754 }, { image: "hedge", x: 370, y: 754 },
  { image: "hedge", x: 660, y: 740 }, { image: "hedge", x: 740, y: 740 },
  { image: "lavender", x: 370, y: 566 }, { image: "lavender", x: 432, y: 578 }, { image: "lavender", x: 480, y: 734 }, { image: "lavender", x: 950, y: 592 },
  { image: "lavender", x: 1096, y: 500 }, { image: "lavender", x: 1160, y: 512 }, { image: "lavender", x: 110, y: 576 }, { image: "lavender", x: 1130, y: 420 },
  { image: "bench", x: 1020, y: 596 }, { image: "bench", x: 340, y: 520 }, { image: "signpost", x: 270, y: 704 },
  { image: "cypress", x: 414, y: 410 }, { image: "cypress", x: 866, y: 330 }, { image: "cypress", x: 1090, y: 232 }, { image: "cypress", x: 1240, y: 250 },
  { image: "cypress", x: 118, y: 470 }, { image: "cypress", x: 1152, y: 620 },
  { image: "tree-blossom", x: 340, y: 330 }, { image: "tree-blossom", x: 80, y: 700 }, { image: "tree-blossom", x: 818, y: 684 }, { image: "tree-blossom", x: 1168, y: 208 },
  { image: "tree-blossom", x: 452, y: 834 }, { image: "tree-pine", x: 56, y: 560 }, { image: "tree-pine", x: 214, y: 356 }, { image: "tree-pine", x: 90, y: 330 },
  { image: "tree-pine", x: 910, y: 190 }, { image: "tree-pine", x: 1240, y: 480 }, { image: "tree-pine", x: 1230, y: 640 }, { image: "tree-pine", x: 820, y: 812 }, { image: "tree-pine", x: 1130, y: 800 },
  { image: "tree-pine", x: 340, y: 150 }, { image: "tree-blossom", x: 190, y: 190 }, { image: "tree-pine", x: 60, y: 160 }, { image: "birch-pine", x: 270, y: 250 }, { image: "birch-pine", x: 140, y: 260 },
  { image: "tree-pine", x: 1250, y: 130 }, { image: "birch-pine", x: 1080, y: 130 }, { image: "birch-pine", x: 40, y: 430 }, { image: "birch-pine", x: 1210, y: 800 },
  { image: "tree-pine", x: 450, y: 196 }, { image: "tree-blossom", x: 560, y: 170 }, { image: "birch-pine", x: 640, y: 150 }, { image: "tree-pine", x: 736, y: 186 }, { image: "tree-pine", x: 520, y: 70 }, { image: "tree-pine", x: 820, y: 120 }, { image: "birch-pine", x: 430, y: 60 }, { image: "tree-blossom", x: 960, y: 74 },
  { image: "bush-pine", x: 130, y: 380 }, { image: "bush-pine", x: 300, y: 380 }, { image: "bush-pine", x: 930, y: 260 }, { image: "bush-pine", x: 1180, y: 446 }, { image: "bush-pine", x: 660, y: 812 }, { image: "bush-pine", x: 170, y: 790 },
];

export const libraryLayout: Layout = {
  ground: "library-ground",
  falling: "petal",
  entrance: [{ x: 190, y: 830 }, { x: 196, y: 712 }],
  stagePositions,
  pathCorners: {
    "lib-cat": [{ x: 210, y: 656 }],
    "lib-head": [{ x: 320, y: 640 }],
    "lib-less": [],
    "lib-grep": [],
    "lib-shelves": [{ x: 644, y: 584 }],
    "lib-find": [{ x: 640, y: 490 }],
    "lib-man": [{ x: 890, y: 484 }],
    "lib-page": [{ x: 1070, y: 440 }],
  },
  exitPath: [{ x: 1128, y: 340 }, { x: 1170, y: 306 }, { x: 1230, y: 296 }, { x: 1310, y: 298 }],
  objects,
  lamps: [
    ...objects.filter((o) => o.image === "stone-lamp").map((o) => ({ x: o.x, y: o.y - 38, radius: 74 })),
    ...[196, 276].map((x) => ({ x, y: 530, radius: 46, from: "lib-cat" })),
    ...[494, 552].map((x) => ({ x, y: 372, radius: 52, from: "lib-shelves" })),
    ...[728, 786].map((x) => ({ x, y: 372, radius: 52, from: "lib-page" })),
    { x: 548, y: 752, radius: 54, from: "lib-less" },
    { x: 640, y: 396, radius: 60, from: "lib-page" },
    { x: 1000, y: 398, radius: 56, from: "lib-man" },
    { x: 1000, y: 182, radius: 170, from: "lib-page" },
    { x: 1206, y: 326, radius: 60, from: "lib-page" },
  ],
  chimneys: [{ x: 281, y: 418, from: "lib-cat" }],
  glints: Array.from({ length: 18 }, (_, i) => {
    const angle = i * 2.4, reach = Math.sqrt((i + 0.5) / 18) * 0.78;
    return { x: pond.x + Math.cos(angle) * pond.rx * reach, y: pond.y + Math.sin(angle) * pond.ry * reach };
  }),
};
