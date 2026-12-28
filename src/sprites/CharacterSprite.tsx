import type { Look } from "../game/shop.ts";
import { FRAME_HEIGHT, FRAME_WIDTH } from "./frames.ts";
import { SHEET_WIDTH, lookLayers } from "./look.ts";

export type Row = 0 | 1 | 2 | 3; // down, up, right, left

interface Props {
  look: Look | "mira";
  scale: number;
  row?: Row;
  frame?: number;
  happy?: boolean;
}

export function CharacterSprite({ look, scale, row = 0, frame = 0, happy = false }: Props) {
  // CSS wants the front layer first
  const layers = look === "mira" ? [{ image: "mira", blocks: 1, block: 0 }] : lookLayers(look).reverse();
  return (
    <span
      aria-hidden="true"
      className={happy ? "sprite sprite-happy" : "sprite"}
      style={{
        width: FRAME_WIDTH * scale,
        height: FRAME_HEIGHT * scale,
        backgroundImage: layers.map((l) => `url(./images/${l.image}.png)`).join(),
        backgroundSize: layers.map((l) => `${SHEET_WIDTH * scale}px ${FRAME_HEIGHT * 4 * l.blocks * scale}px`).join(),
        backgroundPosition: layers.map((l) => `${-frame * FRAME_WIDTH * scale}px ${-(l.block * 4 + row) * FRAME_HEIGHT * scale}px`).join(),
      }}
    />
  );
}
