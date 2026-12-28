import { Canvas } from "./canvas.ts";
import { INK } from "./palette.ts";

import { FRAME_HEIGHT, FRAME_WIDTH } from "../../src/sprites/frames.ts";

interface Look {
  hair: [string, string, string]; // dark, middle, light
  skin: [string, string, string]; // shade, middle, blush
  eyes: string;
  top: [string, string, string];
  legs: [string, string];
  boots: [string, string];
  scarf?: [string, string];
  longHair?: boolean;
  bun?: boolean;
  dress?: boolean;
}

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

type Direction = "down" | "up" | "right";

function frame(look: Look, direction: Direction, step: number): Canvas {
  const c = new Canvas(FRAME_WIDTH, FRAME_HEIGHT);
  const swing = step === 1 ? 1 : step === 3 ? -1 : 0;
  const bob = swing ? 1 : 0;
  const palette = { h: look.hair[1], H: look.hair[2], d: look.hair[0], s: look.skin[1], S: look.skin[0], b: look.skin[2], e: look.eyes, w: "#ffffff", m: "#a8543f" };
  const [dark, middle, light] = look.top;
  const cx = 13;

  const leg = (x: number, lift: number, shade: number) => {
    c.rect(x, 31, 4, 6 - lift, look.legs[shade]);
    c.rect(x, 36 - lift, 4, 4, look.boots[shade]);
    c.rect(x, 36 - lift, 4, 1, look.boots[1 - shade]);
  };
  if (direction === "right") {
    if (swing) { leg(cx - 5, swing > 0 ? 1 : 0, 1); leg(cx + 1, swing > 0 ? 0 : 1, 0); }
    else { leg(cx - 1, 0, 1); leg(cx - 2, 0, 0); }
    c.rect(cx - 1 + (swing ? 3 : 1), 39 - (swing < 0 ? 1 : 0), 3, 1, look.boots[0]);
  } else {
    leg(cx - 5, swing > 0 ? 2 : 0, 0);
    leg(cx + 1, swing < 0 ? 2 : 0, direction === "down" ? 1 : 0);
  }

  const y = 20 + bob;
  if (direction === "right") {
    c.rect(cx - 4, y, 8, 9, (x) => (x < cx - 2 ? dark : x > cx + 1 ? light : middle));
    c.rect(cx - 5, y + 8, look.dress ? 11 : 10, look.dress ? 6 : 4, (x) => (x < cx - 2 ? dark : middle));
    c.rect(cx - 4, y + 7, 8, 1, look.boots[0]);
    const hand = swing * 3;
    c.line(cx - 1, y + 2, cx - 1 + hand, y + 7, dark, 3);
    c.rect(cx - 2 + hand, y + 8, 3, 2, look.skin[1]);
  } else {
    c.rect(cx - 5, y, 10, 9, (x) => (x < cx - 2 ? light : x > cx + 2 ? dark : middle));
    c.rect(cx - 6, y + 8, 12, look.dress ? 6 : 4, (x) => (x < cx - 3 ? light : x > cx + 2 ? dark : middle));
    c.rect(cx - 5, y + 7, 10, 1, look.boots[0]);
    if (direction === "down") c.rect(cx - 1, y + 7, 2, 1, "#f0b63c");
    for (const s of [-1, 1]) {
      const x = s < 0 ? cx - 8 : cx + 5;
      const length = 7 + (s * swing > 0 ? 1 : swing ? -1 : 0);
      c.rect(x, y + 1, 3, length, s < 0 ? middle : dark);
      c.rect(x, y + 1 + length, 3, 2, look.skin[s < 0 ? 1 : 0]);
      c.rect(s < 0 ? cx - 5 : cx + 4, y + 2, 1, 5, dark);
    }
  }
  if (look.longHair) {
    if (direction === "up") c.rect(cx - 7, y - 4, 14, 11, (x, py) => (x % 4 === 0 || py > y + 5 ? look.hair[0] : look.hair[1]));
    else if (direction === "down") for (const x of [cx - 8, cx + 5]) c.rect(x, y - 5, 3, 10, (px) => (px === x ? look.hair[2] : look.hair[1]));
    else c.rect(cx - 8, y - 5, 5, 11, (x) => (x < cx - 6 ? look.hair[1] : look.hair[0]));
  }
  const head = direction === "down" ? front : direction === "up" ? back : side;
  c.rows(cx - 9, 5 + bob, head, palette);
  if (look.bun) {
    const x = direction === "right" ? cx - 7 : cx - 0.5;
    c.ellipse(x, 3 + bob, 4, 2.4, look.hair[1]);
    c.ellipse(x - 1, 2.4 + bob, 2, 1, look.hair[2]);
    c.rect(x - 3, 5 + bob, 7, 1, look.hair[0]);
    c.rect(x - 2, 6 + bob, 5, 1, "#d9573d");
  }
  if (look.scarf) {
    c.rect(cx - 5, y, 10, 2, look.scarf[1]);
    c.rect(cx - 5, y + 2, 10, 1, look.scarf[0]);
    if (direction === "down") c.rect(cx + 1, y + 2, 3, 5, look.scarf[0]);
  }
  c.outline(INK);
  return c;
}

/** Rows: down, up, right, left. Columns: stand, step, stand, step. */
function sheet(look: Look): Canvas {
  const c = new Canvas(FRAME_WIDTH * 4, FRAME_HEIGHT * 4);
  (["down", "up", "right"] as const).forEach((direction, row) => {
    for (let step = 0; step < 4; step++) {
      const image = frame(look, direction, step);
      c.draw(image, step * FRAME_WIDTH, row * FRAME_HEIGHT);
      if (direction === "right") c.draw(image, step * FRAME_WIDTH, 3 * FRAME_HEIGHT, true);
    }
  });
  return c;
}

export const characterSheets = (): Record<string, Canvas> => ({
  "explorer-1": sheet({
    hair: ["#4a2817", "#74421f", "#a4662f"], skin: ["#d79a6e", "#f3c79b", "#ec9f80"], eyes: "#33404a",
    top: ["#2c5a62", "#3b7f84", "#62a5a2"], legs: ["#6b5138", "#52402d"], boots: ["#4a2a16", "#7d4c28"], scarf: ["#c8432e", "#e2694a"],
  }),
  "explorer-2": sheet({
    hair: ["#2a1c22", "#46303a", "#73505a"], skin: ["#a3683f", "#c88c5c", "#c9704f"], eyes: "#2b2320",
    top: ["#a4471a", "#dd7a30", "#f0a35a"], legs: ["#4f4a5c", "#3b3746"], boots: ["#4a2a16", "#7d4c28"], scarf: ["#d8a83c", "#f3d67a"], longHair: true, dress: true,
  }),
  mira: sheet({
    hair: ["#9a8d92", "#c9bdbd", "#eee6e0"], skin: ["#d79a6e", "#f6d0a8", "#ec9f80"], eyes: "#3d6b3c",
    top: ["#4a6b2c", "#6f9440", "#9bbb5d"], legs: ["#5c4632", "#47361f"], boots: ["#4a2a16", "#7d4c28"], scarf: ["#e3cda3", "#f8ecd0"], longHair: true, bun: true, dress: true,
  }),
});
