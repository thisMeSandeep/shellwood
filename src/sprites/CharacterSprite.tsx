import { FRAME_HEIGHT, FRAME_WIDTH } from "./frames.ts";

export type Row = 0 | 1 | 2 | 3; // down, up, right, left

interface Props {
  id: string;
  scale: number;
  row?: Row;
  frame?: number;
  happy?: boolean;
}

export function CharacterSprite({ id, scale, row = 0, frame = 0, happy = false }: Props) {
  return (
    <span
      aria-hidden="true"
      className={happy ? "sprite sprite-happy" : "sprite"}
      style={{
        width: FRAME_WIDTH * scale,
        height: FRAME_HEIGHT * scale,
        backgroundImage: `url(./images/${id}.png)`,
        backgroundSize: `${FRAME_WIDTH * 4 * scale}px ${FRAME_HEIGHT * 4 * scale}px`,
        backgroundPosition: `${-frame * FRAME_WIDTH * scale}px ${-row * FRAME_HEIGHT * scale}px`,
      }}
    />
  );
}
