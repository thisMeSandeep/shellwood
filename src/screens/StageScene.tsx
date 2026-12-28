import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { MAP_HEIGHT, MAP_WIDTH } from "../content/villageLayout.ts";
import type { Point } from "../map/path.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

/** The guide and the player, standing at the stage's own place in the village. */
export function StageScene({ position, characterId, happy, children }: { position: Point; characterId: string; happy: boolean; children: ReactNode }) {
  const picture = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(picture.current!);
    return () => observer.disconnect();
  }, []);
  const scale = size.width > 1000 ? Math.max(3, Math.ceil(size.width / MAP_WIDTH)) : 2;
  const wide = size.width > 760;
  const viewWidth = size.width / scale, viewHeight = size.height / scale;
  const clamp = (value: number, max: number) => Math.round(Math.max(0, Math.min(max, value)));
  const cameraX = clamp(position.x + 20 - viewWidth * (wide ? 0.24 : 0.5), MAP_WIDTH - viewWidth);
  const cameraY = clamp(position.y + 16 - viewHeight, MAP_HEIGHT - viewHeight);
  const x = (position.x - cameraX) * scale, y = (position.y - cameraY) * scale;
  const person = (offset: number) => ({ left: x + offset * scale, top: y });
  return (
    <div className={`scene ${x > size.width / 2 ? "speech-left" : "speech-right"}`}>
      <div ref={picture} className="scene-picture" aria-hidden="true" style={{
        backgroundSize: `${MAP_WIDTH * scale}px ${MAP_HEIGHT * scale}px`,
        backgroundPosition: `${-cameraX * scale}px ${-cameraY * scale}px`,
      }}>
        <div className="person" style={person(-6)}><CharacterSprite id={characterId} scale={scale} row={2} happy={happy} /></div>
        <div className="person" style={person(34)}><CharacterSprite id="mira" scale={scale} row={3} /></div>
      </div>
      {children}
    </div>
  );
}
