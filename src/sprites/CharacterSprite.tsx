import { FRAME_HEIGHT, FRAME_WIDTH } from "./frames.ts";

interface Props {
  id: string;
  scale: number;
  row?: 0 | 1 | 2 | 3; // down, up, right, left
  happy?: boolean;
}

export function CharacterSprite({ id, scale, row = 0, happy = false }: Props) {
  return (
    <span
      aria-hidden="true"
      className={happy ? "sprite sprite-happy" : "sprite"}
      style={{
        width: FRAME_WIDTH * scale,
        height: FRAME_HEIGHT * scale,
        backgroundImage: `url(./images/${id}.png)`,
        backgroundSize: `${FRAME_WIDTH * 4 * scale}px ${FRAME_HEIGHT * 4 * scale}px`,
        backgroundPosition: `0 ${-row * FRAME_HEIGHT * scale}px`,
      }}
    />
  );
}
