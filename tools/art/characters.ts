import { Canvas } from "./canvas.ts";
import { INK } from "./palette.ts";

import { FRAME_HEIGHT, FRAME_WIDTH } from "../../src/sprites/frames.ts";

interface Person {
  hair: [string, string, string]; // dark, middle, light
  skin: [string, string, string]; // shade, middle, blush
  eyes: string;
  longHair?: boolean;
  bun?: string; // the colour of its ribbon
  beard?: boolean;
}

interface Outfit {
  top: [string, string, string];
  legs: [string, string];
  boots: [string, string];
  collar: [string, string];
  scarf?: boolean; // the collar has a loose end
  dress?: boolean;
  onClothes?: (c: Canvas, direction: Direction, y: number) => void; // y is the top of the body
  onHead?: (c: Canvas, direction: Direction, y: number) => void; // y is the top of the hair
}

type Direction = "down" | "up" | "right";

// 18 wide. h/H/d hair, s/S skin, e eye, w eye light, b blush, m mouth
const front = [
  "......hhhhhh......",
  "....hhHHHHhhhh....",
  "...hHHHHHhhhhhd...",
  "..hHHHHhhhhhhhhd..",
  ".hhHHhhhhhhhhhhdd.",
  ".hHHhhhhhhhhhhhhd.",
  ".hHhhhhdhhhdhhhhd.",
  ".hhhhdsshhdsshhhd.",
  ".hhhdssssdssssdhd.",
  ".hhdssssssssssdhd.",
  "..hdseesssseesdd..",
  "..sdswesssswesdS..",
  "..SsseesssseessS..",
  "...sbbssssssbbS...",
  "....sssSmmSssS....",
  "......SSSSSS......",
];
const back = [
  "......hhhhhh......",
  "....hhHHHHhhhh....",
  "...hHHHHHhhhhhd...",
  "..hHHHHhhhhhhhhd..",
  ".hhHHhhhhhhhhhhdd.",
  ".hHHhhhhhhhhhhhhd.",
  ".hHhhhhhhhhhhhhhd.",
  ".hhhhHhhhhhhdhhhd.",
  ".hhhhHhhhdhhdhhhd.",
  ".hhhhhhhhdhhhhhdd.",
  "..hhhdhhhdhhhdhd..",
  "..shhdhhhhhhhddS..",
  "..Shhhdhhdhhdhds..",
  "...dhhdhhdhhddd...",
  "....ddhddhdddd....",
  "......SSSSSS......",
];
const side = [ // facing right
  ".....hhhhhhh......",
  "...hhHHHHhhhhh....",
  "..hHHHHHhhhhhhd...",
  ".hHHHHhhhhhhhhhd..",
  ".hHHhhhhhhhhhhhhd.",
  "hhHhhhhhhhhhhhhhd.",
  "hhhhhhhhhhdhhhhd..",
  "hhhhhhhhhdsshhds..",
  "hhhhhhhhdssssdss..",
  "hhhhhdhhsssssssss.",
  ".hhhdSsdssssees...",
  ".hhhdSSdsssswess..",
  "..hhddsssssseesss.",
  "..dhhdsssssbbsss..",
  "....ddssssssmSs...",
  "......SSSSSSS.....",
];

const cx = 13; // the middle of a frame
const swingOf = (step: number) => (step === 1 ? 1 : step === 3 ? -1 : 0);
const headFor = (direction: Direction) => (direction === "down" ? front : direction === "up" ? back : side);

function drawClothes(c: Canvas, outfit: Outfit, direction: Direction, step: number): void {
  const swing = swingOf(step), y = 20 + (swing ? 1 : 0);
  const [dark, middle, light] = outfit.top;
  const leg = (x: number, lift: number, shade: number) => {
    c.rect(x, 31, 4, 6 - lift, outfit.legs[shade]);
    c.rect(x, 36 - lift, 4, 4, outfit.boots[shade]);
    c.rect(x, 36 - lift, 4, 1, outfit.boots[1 - shade]);
  };
  if (direction === "right") {
    if (swing) { leg(cx - 5, swing > 0 ? 1 : 0, 1); leg(cx + 1, swing > 0 ? 0 : 1, 0); }
    else { leg(cx - 1, 0, 1); leg(cx - 2, 0, 0); }
    c.rect(cx - 1 + (swing ? 3 : 1), 39 - (swing < 0 ? 1 : 0), 3, 1, outfit.boots[0]);
    c.rect(cx - 4, y, 8, 9, (x) => (x < cx - 2 ? dark : x > cx + 1 ? light : middle));
    c.rect(cx - 5, y + 8, outfit.dress ? 11 : 10, outfit.dress ? 6 : 4, (x) => (x < cx - 2 ? dark : middle));
    c.rect(cx - 4, y + 7, 8, 1, outfit.boots[0]);
    outfit.onClothes?.(c, direction, y);
    c.line(cx - 1, y + 2, cx - 1 + swing * 3, y + 7, dark, 3);
    return;
  }
  leg(cx - 5, swing > 0 ? 2 : 0, 0);
  leg(cx + 1, swing < 0 ? 2 : 0, direction === "down" ? 1 : 0);
  c.rect(cx - 5, y, 10, 9, (x) => (x < cx - 2 ? light : x > cx + 2 ? dark : middle));
  c.rect(cx - 6, y + 8, 12, outfit.dress ? 6 : 4, (x) => (x < cx - 3 ? light : x > cx + 2 ? dark : middle));
  c.rect(cx - 5, y + 7, 10, 1, outfit.boots[0]);
  if (direction === "down") c.rect(cx - 1, y + 7, 2, 1, "#f0b63c");
  for (const s of [-1, 1]) {
    c.rect(s < 0 ? cx - 8 : cx + 5, y + 1, 3, armLength(s, swing), s < 0 ? middle : dark);
    c.rect(s < 0 ? cx - 5 : cx + 4, y + 2, 1, 5, dark);
  }
  outfit.onClothes?.(c, direction, y);
}

const armLength = (side: number, swing: number) => 7 + (side * swing > 0 ? 1 : swing ? -1 : 0);

function drawPerson(c: Canvas, person: Person, direction: Direction, step: number): void {
  const swing = swingOf(step), bob = swing ? 1 : 0, y = 20 + bob;
  const palette = { h: person.hair[1], H: person.hair[2], d: person.hair[0], s: person.skin[1], S: person.skin[0], b: person.skin[2], e: person.eyes, w: "#ffffff", m: "#a8543f" };
  if (direction === "right") c.rect(cx - 2 + swing * 3, y + 8, 3, 2, person.skin[1]);
  else for (const s of [-1, 1]) c.rect(s < 0 ? cx - 8 : cx + 5, y + 1 + armLength(s, swing), 3, 2, person.skin[s < 0 ? 1 : 0]);
  if (person.longHair) {
    if (direction === "up") c.rect(cx - 7, y - 4, 14, 11, (x, py) => (x % 4 === 0 || py > y + 5 ? person.hair[0] : person.hair[1]));
    else if (direction === "down") for (const x of [cx - 8, cx + 5]) c.rect(x, y - 5, 3, 10, (px) => (px === x ? person.hair[2] : person.hair[1]));
    else c.rect(cx - 8, y - 5, 5, 11, (x) => (x < cx - 6 ? person.hair[1] : person.hair[0]));
  }
  c.rows(cx - 9, 5 + bob, headFor(direction), palette);
  if (person.beard && direction === "down") c.rows(cx - 9, 17 + bob, ["..hs..........sd..", "...hhsshhhhsshd...", "....hhhmmmmhhd....", "......hhhhhd......"], palette);
  if (person.beard && direction === "right") c.rows(cx - 9, 17 + bob, [".........h........", ".........hhssshh..", "........hhhhhmh...", ".........hhhhd...."], palette);
  if (person.bun) {
    const x = direction === "right" ? cx - 7 : cx - 0.5;
    c.ellipse(x, 3 + bob, 4, 2.4, person.hair[1]);
    c.ellipse(x - 1, 2.4 + bob, 2, 1, person.hair[2]);
    c.rect(x - 3, 5 + bob, 7, 1, person.hair[0]);
    c.rect(x - 2, 6 + bob, 5, 1, person.bun);
  }
}

function drawTop(c: Canvas, outfit: Outfit, direction: Direction, step: number): void {
  const bob = step % 2, y = 20 + bob;
  outfit.onHead?.(c, direction, 5 + bob);
  c.rect(cx - 5, y, 10, 2, outfit.collar[1]);
  c.rect(cx - 5, y + 2, 10, 1, outfit.collar[0]);
  if (direction === "down" && outfit.scarf) c.rect(cx + 1, y + 2, 3, 5, outfit.collar[0]);
}

type Draw = (c: Canvas, direction: Direction, step: number) => void;

/** Rows: down, up, right, left. Columns: stand, step, stand, step. Each block of 4 rows is one layer. */
function sheet(blocks: { draw: Draw; outline: boolean }[]): Canvas {
  const c = new Canvas(FRAME_WIDTH * 4, FRAME_HEIGHT * 4 * blocks.length);
  blocks.forEach(({ draw, outline }, block) => (["down", "up", "right"] as const).forEach((direction, row) => {
    for (let step = 0; step < 4; step++) {
      const image = new Canvas(FRAME_WIDTH, FRAME_HEIGHT);
      draw(image, direction, step);
      if (outline) image.outline(INK);
      c.draw(image, step * FRAME_WIDTH, (block * 4 + row) * FRAME_HEIGHT);
      if (direction === "right") c.draw(image, step * FRAME_WIDTH, (block * 4 + 3) * FRAME_HEIGHT, true);
    }
  }));
  return c;
}

/**
 * A figure is drawn as: outfit block 0, person block 0, outfit block 1, person block 1, outfit block 2.
 * The outlined blocks lie at the bottom, so any person fits any outfit and the outline goes around both.
 */
function personSheet(person: Person): Canvas {
  const draw: Draw = (c, d, step) => drawPerson(c, person, d, step);
  return sheet([{ draw, outline: true }, { draw, outline: false }]);
}
function outfitSheet(outfit: Outfit): Canvas {
  const clothes: Draw = (c, d, step) => drawClothes(c, outfit, d, step), top: Draw = (c, d, step) => drawTop(c, outfit, d, step);
  return sheet([{ draw: (c, d, step) => { clothes(c, d, step); top(c, d, step); }, outline: true }, { draw: clothes, outline: false }, { draw: top, outline: false }]);
}
const wholeSheet = (person: Person, outfit: Outfit): Canvas =>
  sheet([{ draw: (c, d, step) => { drawClothes(c, outfit, d, step); drawPerson(c, person, d, step); drawTop(c, outfit, d, step); }, outline: true }]);

const GOLD = "#f0b63c", RED = "#c8432e", LEATHER = "#8a5a33";
const brownBoots: [string, string] = ["#4a2a16", "#7d4c28"];

const forestRanger: Outfit = {
  top: ["#2f5230", "#477a3f", "#6fa055"], legs: ["#6b5138", "#52402d"], boots: brownBoots, collar: ["#22402a", "#3a6638"], dress: true,
  onClothes(c, d, y) { if (d === "down") c.line(cx - 4, y + 2, cx + 3, y + 7, LEATHER, 2); if (d === "up") { c.box(cx - 1, y + 1, 5, 10, LEATHER, "#5b3a22"); for (const x of [0, 2]) c.rect(cx + x, y - 1, 1, 3, "#f3ead2"); } },
  onHead(c, d, y) {
    const [dark, middle, light] = ["#22402a", "#3a6638", "#5b8c4a"];
    c.rows(cx - 11, y - 4, d === "right"
      ? [".......mmmm...........", ".....llmmmmmm.........", "....lllmmmmmmmm.......", "...llmmmmmmmmmmmm.....", "...lmmmmmmmmmmmmmm....", "..lmmmmmmmmmmmmmmmm...", ".ddddddddddddddddddd..", "..dddddddddddddddddddd"]
      : [".........mmmm.........", ".......llmmmmmm.......", "......llmmmmmmmm......", ".....llmmmmmmmmmm.....", "....llmmmmmmmmmmmm....", "...llmmmmmmmmmmmmmm...", "..dddddddddddddddddd..", ".dddddddddddddddddddd."], { d: dark, m: middle, l: light });
    const x = d === "right" ? cx - 4 : d === "down" ? cx + 5 : cx - 6;
    c.line(x, y + 1, x - 3, y - 4, RED, 2); c.set(x - 3, y - 5, "#f3ead2");
  },
};
const ninja: Outfit = {
  top: ["#1d2233", "#2c3450", "#465072"], legs: ["#262c42", "#1d2233"], boots: ["#141826", "#465072"], collar: ["#1d2233", "#2c3450"],
  onClothes(c, d, y) {
    if (d === "down") { c.line(cx - 4, y + 2, cx, y + 6, "#465072"); c.line(cx + 3, y + 2, cx, y + 6, "#465072"); }
    c.rect(d === "right" ? cx - 4 : cx - 5, y + 7, d === "right" ? 8 : 10, 2, RED);
    if (d === "down") c.rect(cx + 2, y + 9, 2, 4, "#a1301f");
  },
  onHead(c, d, y) {
    const [dark, middle, light] = this.top as [string, string, string];
    const all = { h: middle, H: light, d: dark, s: middle, S: dark, b: middle, e: middle, w: middle, m: middle };
    headFor(d).forEach((row, j) => c.rows(cx - 9, y + j, [row], d !== "up" && j >= 10 && j <= 12 ? { h: middle, H: light, d: dark } : all)); // a gap for the eyes
    if (d === "right") { c.rect(cx - 9, y + 7, 17, 2, RED); c.line(cx - 10, y + 8, cx - 12, y + 12, RED, 2); }
    else c.rect(cx - 8, y + 7, 16, 2, RED);
    if (d === "up") { c.rect(cx - 1, y + 7, 3, 3, "#a1301f"); c.line(cx - 1, y + 10, cx - 3, y + 14, RED, 2); c.line(cx + 1, y + 10, cx + 3, y + 13, RED, 2); }
  },
};
const shipCaptain: Outfit = {
  top: ["#1d3152", "#2b4a78", "#476c9e"], legs: ["#e6dfcc", "#c6bda6"], boots: ["#20202a", "#4a4a58"], collar: ["#d8cfb8", "#fbf6e6"], dress: true,
  onClothes(c, d, y) {
    if (d === "down") { c.rect(cx - 1, y + 2, 2, 5, "#fbf6e6"); for (const j of [3, 5, 9, 11]) { c.set(cx - 3, y + j, GOLD); c.set(cx + 2, y + j, GOLD); } }
    if (d !== "right") for (const x of [cx - 8, cx + 5]) { c.rect(x, y + 1, 3, 1, GOLD); c.rect(x, y + 6, 3, 1, GOLD); }
  },
  onHead(c, d, y) {
    const white = ["#cfc6b0", "#f1ead6", "#fffdf4"];
    c.rows(cx - 11, y - 3, d === "right"
      ? ["....llllllllll........", "..llllmmmmmmmmmmm.....", ".llmmmmmmmmmmmmmmmm...", ".mmmmmmmmmmmmmmmmdd...", "...nnnnnnnnnnnnnnn....", "...nnnnnnnnnnnngnn....", "...kkkkkkkkkkkkkkkkk..", ".............kkkkkkkk."]
      : [".....llllllllllll.....", "..llllllmmmmmmmmmmmm..", ".lllmmmmmmmmmmmmmmmmm.", "..mmmmmmmmmmmmmmmmdd..", "...nnnnnnnnnnnnnnnn...", "...nnnnnnnnnnnnnnnn...", ...(d === "down" ? ["...kkkkkkkkkkkkkkkk...", "....kkkkkkkkkkkkkk...."] : [])],
    { l: white[2], m: white[1], d: white[0], n: "#1d3152", k: "#20202a", g: GOLD });
    if (d === "down") { c.rect(cx - 2, y - 1, 4, 4, GOLD); c.rect(cx - 1, y, 2, 2, "#fff0b8"); }
  },
};
const carpenter: Outfit = {
  top: ["#a8632a", "#d08a3e", "#eab066"], legs: ["#4d6680", "#3a4f66"], boots: brownBoots, collar: ["#a1301f", RED], scarf: false,
  onClothes(c, d, y) {
    const [cloth, shade, seam] = ["#a9794a", "#85592f", "#d9ae78"];
    if (d === "down") { c.rect(cx - 4, y + 3, 8, 11, cloth); c.rect(cx - 4, y + 3, 8, 1, seam); c.rect(cx + 3, y + 4, 1, 10, shade); c.box(cx - 3, y + 8, 6, 4, cloth, shade); c.rect(cx - 1, y + 6, 1, 4, GOLD); }
    if (d === "right") { c.rect(cx, y + 3, 5, 11, cloth); c.rect(cx, y + 3, 1, 11, shade); }
    if (d === "up") { c.line(cx - 4, y + 2, cx + 2, y + 7, shade); c.line(cx + 3, y + 2, cx - 3, y + 7, shade); c.rect(cx - 5, y + 7, 10, 1, shade); c.box(cx - 2, y + 7, 4, 3, cloth, shade); }
  },
  onHead(c, d, y) {
    const [dark, middle, light] = ["#5a4636", "#7f6650", "#a68a6e"];
    c.rows(cx - 11, y - 2, d === "right"
      ? [".....lllmmmm..........", "...lllmmmmmmmmm.......", "..llmmmmmmmmmmmmm.....", "..lmmmmmmmmmmmmmmmm...", "..dmmmmmmmmmmmmmmmmm..", "...dddddddddddddddddd."]
      : [".......llllmmmm.......", ".....lllmmmmmmmmm.....", "...lllmmmmmmmmmmmmm...", "..llmmmmmmmmmmmmmmmm..", "..dmmmmmmmmmmmmmmmmd..", d === "down" ? "...dddddddddddddddd..." : "....dddddddddddddd...."], { d: dark, m: middle, l: light });
    if (d === "down") { c.line(cx + 6, y + 6, cx + 9, y + 2, GOLD, 2); c.set(cx + 9, y + 1, RED); } // a pencil behind the ear
  },
};

const librarian: Outfit = {
  top: ["#5a2440", "#7d3658", "#a5557a"], legs: ["#3f3a4e", "#302c3e"], boots: ["#2a2430", "#5a4e60"], collar: ["#d8cfb8", "#fbf6e6"], dress: true,
  onClothes(c, d, y) {
    if (d === "down") { c.rect(cx - 1, y + 2, 2, 12, GOLD); c.box(cx + 2, y + 8, 5, 6, "#3b7f84", INK); c.rect(cx + 3, y + 9, 1, 4, "#fbf6e6"); }
    if (d === "right") c.rect(cx + 3, y + 2, 1, 12, GOLD);
    if (d === "up") c.rect(cx - 6, y + 12, 12, 1, GOLD);
  },
  onHead(c, d, y) {
    const [dark, middle, light] = ["#2b2747", "#3f3a66", "#6f69a0"];
    if (d === "down") for (const x of [cx - 5, cx + 1]) { c.rect(x, y + 9, 4, 1, GOLD); c.rect(x, y + 13, 4, 1, GOLD); c.rect(x - 1, y + 10, 1, 3, GOLD); c.rect(x + 4, y + 10, 1, 3, GOLD); }
    if (d === "right") { c.rect(cx + 2, y + 9, 4, 1, GOLD); c.rect(cx + 2, y + 13, 4, 1, GOLD); c.rect(cx + 1, y + 10, 1, 3, GOLD); c.rect(cx - 3, y + 10, 4, 1, GOLD); }
    c.rect(cx - 7, y, 14, 4, (x) => (x < cx - 3 ? light : middle)); c.rect(cx - 7, y + 3, 14, 1, dark);
    c.polygon([[cx - 11, y - 1], [cx, y - 5], [cx + 10, y - 1], [cx, y + 2]], (x, py) => (py < y - 2 && x < cx + 2 ? light : middle));
    c.line(cx - 10, y, cx, y + 3, dark); c.line(cx, y + 3, cx + 10, y, dark);
    const x = d === "up" ? cx - 8 : cx + 7;
    c.line(cx, y - 2, x, y - 1, GOLD); c.rect(x, y - 1, 1, 6, GOLD); c.rect(x - 1, y + 4, 3, 3, GOLD);
  },
};

const engineer: Outfit = {
  top: ["#a5452c", "#cf6a40", "#ea9668"], legs: ["#33527a", "#26405f"], boots: brownBoots, collar: ["#a5452c", "#ea9668"], scarf: false,
  onClothes(c, d, y) {
    const [cloth, shade, seam] = ["#3f6496", "#2c4a72", "#6d92c0"];
    if (d === "down") { c.rect(cx - 5, y + 6, 10, 8, cloth); for (const x of [cx - 5, cx + 3]) c.rect(x, y + 1, 2, 5, cloth); c.rect(cx - 5, y + 6, 10, 1, seam); c.set(cx - 4, y + 7, GOLD); c.set(cx + 3, y + 7, GOLD); c.box(cx - 2, y + 9, 5, 4, cloth, shade); c.rect(cx, y + 7, 1, 4, "#d6d0c2"); }
    if (d === "right") { c.rect(cx - 2, y + 6, 7, 8, cloth); c.rect(cx, y + 1, 2, 5, cloth); c.rect(cx - 2, y + 6, 7, 1, seam); c.rect(cx - 2, y + 7, 1, 7, shade); }
    if (d === "up") { c.rect(cx - 5, y + 8, 10, 6, cloth); c.line(cx - 4, y + 1, cx + 3, y + 8, cloth, 2); c.line(cx + 3, y + 1, cx - 4, y + 8, cloth, 2); c.rect(cx - 5, y + 13, 10, 1, shade); }
  },
  onHead(c, d, y) {
    const [dark, middle, light] = ["#b9791c", "#f0b63c", "#fbdc7a"];
    c.rows(cx - 11, y - 3, d === "right"
      ? ["......llmmmm..........", "....lllmmmmmmmm.......", "...llmmmmmmmmmmm......", "..llmmmmmmmmmmmmm.....", "..lmmmmmmmmmmmmmm.....", "..mmmmmmmmmmmmmmmmmm..", "..dddddddddddddddddd.."]
      : [".......llmmmmm........", ".....lllmmmmmmmm......", "....llmmmmmmmmmmm.....", "...llmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmm....", "..mmmmmmmmmmmmmmmmmm..", "..dddddddddddddddddd.."], { d: dark, m: middle, l: light });
    c.rect(cx - 1, y - 3, 2, 5, light);
    if (d === "down") for (const x of [cx - 6, cx + 1]) c.box(x, y + 1, 6, 5, "#8fd0d6", INK); // goggles
    if (d === "right") c.box(cx + 2, y + 1, 6, 5, "#8fd0d6", INK);
  },
};

const knight: Outfit = {
  top: ["#6d7885", "#9aa6b1", "#ccd5da"], legs: ["#7d8894", "#5f6a77"], boots: ["#4a535f", "#8f9ba6"], collar: ["#8f1f2c", "#c8323f"], scarf: false,
  onClothes(c, d, y) {
    const [cloth, shade] = ["#b8303c", "#8a1f2b"];
    if (d === "down") { c.rect(cx - 3, y + 2, 6, 12, cloth); c.rect(cx + 2, y + 2, 1, 12, shade); c.rect(cx - 5, y + 8, 10, 1, GOLD); c.rect(cx - 1, y + 4, 2, 3, GOLD); }
    if (d === "right") { c.rect(cx, y + 2, 4, 12, cloth); c.rect(cx - 3, y + 8, 7, 1, GOLD); }
    if (d === "up") { c.rect(cx - 5, y + 2, 10, 13, cloth); c.rect(cx - 5, y + 2, 2, 13, shade); c.rect(cx, y + 3, 1, 12, shade); }
  },
  onHead(c, d, y) {
    const [dark, middle, light] = ["#6d7885", "#a3afb9", "#dbe2e5"];
    c.rows(cx - 11, y - 1, d === "right"
      ? [".....lllmmm...........", "...lllmmmmmmm.........", "..llmmmmmmmmmmm.......", "..lmmmmmmmmmmmmmm.....", "..lmmmmmmmmmmmmmmm....", "..mmmmmmmmmmmmmmmm....", "..mmmmmmmmdddddddd....", "..mmmmmmd.............", "..mmmmmmd.............", "..mmmmmmd.............", "..dmmmmmd.............", "...ddddd.............."]
      : d === "up"
        ? [".......lllmmmm........", ".....lllmmmmmmmm......", "....llmmmmmmmmmmm.....", "...llmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmd....", "...mmmmmmmmmmmmmmd....", "...mmmmmmmmmmmmmmd....", "...mmmmmmmmmmmmmmd....", "...mmmmmmmmmmmmmmd....", "...dmmmmmmmmmmmmdd....", "....dddddddddddd......"]
        : [".......lllmmmm........", ".....lllmmmmmmmm......", "....llmmmmmmmmmmm.....", "...llmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmd....", "...mmdddddddddddmd....", "...mm...........md....", "...mm...........md....", "...mm...........md....", "...dm...........dd...."], { d: dark, m: middle, l: light });
    const back = d === "right" ? cx - 4 : cx;
    c.ellipse(back, y - 1, 3, 3, "#8a1f2b"); c.ellipse(back - 1, y - 2, 2, 2, "#d9404c"); c.rect(back - 1, y, 2, 2, "#d9404c"); // feathers
  },
};

const pirate: Outfit = {
  top: ["#b9ae98", "#f3ead6", "#fffaf0"], legs: ["#3a2f45", "#2a2233"], boots: ["#2b1a12", "#5a3a22"], collar: ["#b9ae98", "#fffaf0"], scarf: false,
  onClothes(c, d, y) {
    const [stripe, coat, trim, shade] = ["#c23b3b", "#7a2436", "#e0b23c", "#5a1826"];
    // A striped shirt under an open red coat, with a wide belt
    if (d === "down") {
      for (const dy of [1, 3, 5]) c.rect(cx - 2, y + dy, 5, 1, stripe);
      c.rect(cx - 5, y, 3, 13, coat); c.rect(cx + 3, y, 2, 13, shade); c.rect(cx - 3, y, 1, 13, trim); c.rect(cx + 3, y, 1, 13, trim);
      c.rect(cx - 3, y + 7, 7, 2, "#2b1a12"); c.rect(cx - 1, y + 7, 3, 2, trim);
    }
    if (d === "right") { c.rect(cx - 4, y, 6, 13, coat); c.rect(cx + 2, y + 1, 2, 1, stripe); c.rect(cx + 2, y + 3, 2, 1, stripe); c.rect(cx + 2, y + 5, 2, 1, stripe); c.rect(cx + 1, y, 1, 13, trim); c.rect(cx - 4, y + 7, 8, 2, "#2b1a12"); }
    if (d === "up") { c.rect(cx - 5, y, 10, 13, coat); c.rect(cx, y + 8, 1, 5, shade); c.rect(cx - 5, y + 12, 10, 1, trim); c.rect(cx - 5, y + 7, 10, 1, "#2b1a12"); }
  },
  onHead(c, d, y) {
    // A black hat with a golden edge and a small skull, and an eye patch
    const [hat, light, trim] = ["#2a2430", "#453c50", "#e0b23c"], mid = d === "right" ? cx - 1 : cx - 0.5;
    c.ellipse(mid, y - 1, 7, 5, hat); c.rect(mid - 6, y - 4, 9, 1, light);
    c.polygon([[mid - 11, y - 1], [mid - 7, y - 3], [mid + 7, y - 3], [mid + 11, y - 1], [mid + 8, y + 3], [mid - 8, y + 3]], hat);
    c.rect(mid - 8, y + 3, 17, 1, trim); for (const s of [-1, 1]) { c.set(mid + s * 9, y + 2, trim); c.set(mid + s * 10, y + 1, trim); c.set(mid + s * 11, y, trim); }
    if (d === "down") { c.rect(mid - 2, y - 3, 5, 3, "#fffaf0"); c.rect(mid - 1, y, 3, 1, "#fffaf0"); c.set(mid - 1, y - 2, hat); c.set(mid + 1, y - 2, hat); c.box(cx + 2, y + 9, 5, 4, "#2a2430", "#2a2430"); c.line(cx + 2, y + 9, cx - 5, y + 5, "#2a2430"); }
  },
};
const miner: Outfit = {
  top: ["#a33b24", "#cf5a34", "#ea8354"], legs: ["#3f5877", "#2f445f"], boots: ["#2b1a12", "#5a3a22"], collar: ["#d8a83c", "#f3d67a"], scarf: true,
  onClothes(c, d, y) {
    // Blue overalls with two straps, and coal dust on the knees
    const [cloth, shade, light] = ["#48678a", "#32496a", "#6b8cb0"];
    if (d === "down") { c.rect(cx - 5, y + 6, 10, 7, cloth); for (const x of [cx - 4, cx + 2]) c.rect(x, y + 1, 2, 5, cloth); c.rect(cx - 5, y + 6, 10, 1, light); c.set(cx - 3, y + 7, GOLD); c.set(cx + 2, y + 7, GOLD); c.rect(cx - 2, y + 9, 4, 3, shade); }
    if (d === "right") { c.rect(cx - 4, y + 6, 8, 7, cloth); c.rect(cx, y + 1, 2, 5, cloth); c.rect(cx - 4, y + 6, 8, 1, light); c.rect(cx - 4, y + 7, 1, 6, shade); }
    if (d === "up") { c.rect(cx - 5, y + 7, 10, 6, cloth); c.line(cx - 4, y + 1, cx + 2, y + 7, cloth, 2); c.line(cx + 3, y + 1, cx - 3, y + 7, cloth, 2); c.rect(cx - 5, y + 12, 10, 1, shade); }
  },
  onHead(c, d, y) {
    // A steel helmet with a lamp
    const [dark, middle, light] = ["#5d4a3c", "#8a6e56", "#b89a7a"];
    c.rows(cx - 11, y - 3, d === "right"
      ? ["......llmmmm..........", "....lllmmmmmmm........", "...llmmmmmmmmmmm......", "..llmmmmmmmmmmmmm.....", "..lmmmmmmmmmmmmmm.....", "..mmmmmmmmmmmmmmmmm...", ".dddddddddddddddddddd."]
      : [".......llmmmmm........", ".....lllmmmmmmmm......", "....llmmmmmmmmmmm.....", "...llmmmmmmmmmmmmm....", "...lmmmmmmmmmmmmmm....", "..mmmmmmmmmmmmmmmmmm..", ".dddddddddddddddddddd."], { d: dark, m: middle, l: light });
    if (d === "down") { c.ellipse(cx - 0.5, y - 1, 3.4, 3.4, INK); c.ellipse(cx - 0.5, y - 1, 2.6, 2.6, "#fdf0a8"); c.set(cx - 1, y - 2, "#ffffff"); }
    if (d === "right") { c.box(cx + 4, y - 3, 5, 5, "#fdf0a8", INK); c.rect(cx + 7, y - 2, 1, 3, "#ffffff"); }
    if (d === "up") c.rect(cx - 6, y + 1, 12, 1, dark);
  },
};
const inventor: Outfit = {
  top: ["#aeb8bd", "#dde3e4", "#f7f9f8"], legs: ["#4c5563", "#39414d"], boots: ["#5a3a22", "#8d5c30"], collar: ["#cbd3d6", "#f7f9f8"], scarf: false,
  onClothes(c, d, y) {
    const [coat, shade, tie] = ["#eef2f2", "#b9c3c7", "#d08a2c"];
    if (d === "down") { c.rect(cx - 5, y + 8, 10, 7, coat); c.rect(cx, y + 3, 1, 12, shade); c.rect(cx - 2, y + 1, 4, 2, "#3b7f84"); c.rect(cx - 1, y + 2, 2, 5, "#3b7f84"); c.rect(cx - 5, y + 9, 3, 1, shade); c.rect(cx + 2, y + 9, 3, 1, shade); c.rect(cx + 3, y + 4, 1, 3, tie); }
    if (d === "right") { c.rect(cx - 3, y + 8, 7, 7, coat); c.rect(cx + 2, y + 3, 1, 12, shade); c.rect(cx - 2, y + 9, 3, 1, shade); }
    if (d === "up") { c.rect(cx - 5, y + 8, 10, 7, coat); c.rect(cx, y + 9, 1, 6, shade); c.rect(cx - 3, y + 7, 6, 1, shade); }
  },
  onHead(c, d, y) {
    // A leather strap with brass goggles
    const [strap, brass, glass] = ["#6b4222", "#d08a2c", "#8fd0d6"], side = d === "right";
    c.rect(cx - 8, y + 1, side ? 13 : 16, 2, strap);
    if (d === "down") for (const x of [cx - 7, cx + 1]) { c.box(x, y - 1, 6, 6, glass, brass); c.set(x + 1, y, "#eafcfb"); c.set(x + 2, y, "#eafcfb"); }
    if (side) { c.box(cx + 2, y - 1, 6, 6, glass, brass); c.set(cx + 3, y, "#eafcfb"); }
  },
};

const people: Record<string, Person> = {
  "explorer-1": { hair: ["#4a2817", "#74421f", "#a4662f"], skin: ["#d79a6e", "#f3c79b", "#ec9f80"], eyes: "#33404a" },
  "explorer-2": { hair: ["#2a1c22", "#46303a", "#73505a"], skin: ["#a3683f", "#c88c5c", "#c9704f"], eyes: "#2b2320", longHair: true },
  "explorer-3": { hair: ["#17141a", "#2d2833", "#514859"], skin: ["#74472b", "#97633f", "#a5604a"], eyes: "#1c1512", beard: true },
  "explorer-4": { hair: ["#7d2a17", "#b84a2a", "#e08650"], skin: ["#dfa685", "#fbdcc2", "#f0a995"], eyes: "#3d6b3c", bun: "#3b7f84" },
};
const travellerClothes: Record<string, Outfit> = {
  "explorer-1": { top: ["#2c5a62", "#3b7f84", "#62a5a2"], legs: ["#6b5138", "#52402d"], boots: brownBoots, collar: [RED, "#e2694a"], scarf: true },
  "explorer-2": { top: ["#a4471a", "#dd7a30", "#f0a35a"], legs: ["#4f4a5c", "#3b3746"], boots: brownBoots, collar: ["#d8a83c", "#f3d67a"], scarf: true, dress: true },
  "explorer-3": { top: ["#8a6a24", "#c39a3c", "#e6c46c"], legs: ["#4d4636", "#3a3428"], boots: brownBoots, collar: ["#2c5a62", "#3b7f84"], scarf: true },
  "explorer-4": { top: ["#4a3f78", "#6b5da3", "#9489c8"], legs: ["#5c4632", "#47361f"], boots: brownBoots, collar: ["#e3cda3", "#f8ecd0"], scarf: true, dress: true },
};

export const characterSheets = (): Record<string, Canvas> => ({
  ...Object.fromEntries(Object.entries(people).map(([id, person]) => [id, personSheet(person)])),
  ...Object.fromEntries(Object.entries(travellerClothes).map(([id, outfit]) => [`traveller-${id}`, outfitSheet(outfit)])),
  "outfit-ranger": outfitSheet(forestRanger),
  "outfit-ninja": outfitSheet(ninja),
  "outfit-captain": outfitSheet(shipCaptain),
  "outfit-carpenter": outfitSheet(carpenter),
  "outfit-librarian": outfitSheet(librarian),
  "outfit-engineer": outfitSheet(engineer),
  "outfit-knight": outfitSheet(knight),
  "outfit-inventor": outfitSheet(inventor),
  "outfit-pirate": outfitSheet(pirate),
  "outfit-miner": outfitSheet(miner),
  mira: wholeSheet(
    { hair: ["#9a8d92", "#c9bdbd", "#eee6e0"], skin: ["#d79a6e", "#f6d0a8", "#ec9f80"], eyes: "#3d6b3c", longHair: true, bun: "#d9573d" },
    { top: ["#4a6b2c", "#6f9440", "#9bbb5d"], legs: ["#5c4632", "#47361f"], boots: brownBoots, collar: ["#e3cda3", "#f8ecd0"], scarf: true, dress: true },
  ),
});

/** One standing figure for the story pictures. "hair" and "top" go from dark to light. */
export function figure(look: { hair: Person["hair"]; top: Outfit["top"]; legs?: Outfit["legs"]; beard?: boolean; longHair?: boolean; glasses?: boolean; skin?: Person["skin"] }, direction: Direction, step = 0): Canvas {
  const c = new Canvas(FRAME_WIDTH, FRAME_HEIGHT);
  const person: Person = { hair: look.hair, skin: look.skin ?? ["#d79a6e", "#f3c79b", "#ec9f80"], eyes: "#33404a", beard: look.beard, longHair: look.longHair };
  const outfit: Outfit = { top: look.top, legs: look.legs ?? ["#4c5563", "#39414d"], boots: brownBoots, collar: [look.top[0], look.top[2]], scarf: false };
  drawClothes(c, outfit, direction, step); drawPerson(c, person, direction, step); drawTop(c, outfit, direction, step);
  if (look.glasses && direction === "down") { for (const x of [cx - 6, cx + 1]) c.box(x, 14, 5, 5, "#dff3f5", "#3b3b48"); c.rect(cx - 1, 16, 2, 1, "#3b3b48"); for (const x of [cx - 4, cx + 3]) c.rect(x, 16, 1, 2, "#33404a"); }
  if (look.glasses && direction === "right") { c.rect(cx - 2, 16, 8, 1, "#3b3b48"); c.box(cx + 2, 14, 5, 5, "#dff3f5", "#3b3b48"); c.rect(cx + 4, 16, 1, 2, "#33404a"); }
  c.outline(INK);
  return c;
}
