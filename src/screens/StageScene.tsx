import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { playFootstep } from "../audio/audio.ts";
import { MAP_HEIGHT, MAP_WIDTH, type Place } from "../content/placeTypes.ts";
import type { Look } from "../game/shop.ts";
import { type DirectoryPlace, directoryMap } from "../map/directories.ts";
import type { Point } from "../map/path.ts";
import { CharacterSprite, type Row } from "../sprites/CharacterSprite.tsx";
import { PlacePicture } from "./PlacePicture.tsx";

interface Props {
  place: Place;
  doneIds: string[]; // finished stages, which change how the place looks
  directory: string; // the character stands here, and walks when it changes
  visit: string; // a new value moves the character at once, without walking
  showNames: boolean;
  look: Look;
  happy: boolean;
  children: ReactNode;
}

interface Pose {
  index: number;
  lift: number;
  mira: Point;
  walking: boolean;
  row: Row;
  miraRow: Row;
  frame: number;
}

const MIRA_GAP = 36;

function pointOn(path: Point[], index: number, lift = 0): Point {
  const last = path.length - 1;
  const i = Math.min(last, Math.floor(index)), a = path[i], b = path[Math.min(last, i + 1)], t = Math.min(1, index - i);
  // Past the end of the path, the line simply continues to the right
  return { x: a.x + (b.x - a.x) * t + Math.max(0, index - last) * 2, y: a.y + (b.y - a.y) * t - lift };
}

function standing(path: Point[], place: DirectoryPlace): Pose {
  const p = pointOn(path, place.index, place.lift);
  return { index: place.index, lift: place.lift, mira: { x: p.x + MIRA_GAP, y: p.y }, walking: false, row: 2, miraRow: 3, frame: 0 };
}

const rowFor = (dx: number, dy: number): Row => (Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 2 : 3) : dy > 0 ? 0 : 1);
const toward = (value: number, target: number, step: number) => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));

/** The guide and the player at the place. Changing directory in the terminal walks them to its place. */
export function StageScene({ place: world, doneIds, directory, visit, showNames, look, happy, children }: Props) {
  const picture = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const { path, placeOf } = useMemo(() => directoryMap(world), [world]);
  const pointAt = (index: number, lift = 0) => pointOn(path, index, lift);
  const place = placeOf(directory);
  const [pose, setPose] = useState(() => standing(path, place));
  const [visited, setVisited] = useState<DirectoryPlace[]>([place]);
  const live = useRef(pose);
  const lastVisit = useRef(visit);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(picture.current!);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const show = (next: Pose) => { live.current = next; setPose(next); };
    const jump = visit !== lastVisit.current || matchMedia("(prefers-reduced-motion: reduce)").matches;
    setVisited((old) => (visit !== lastVisit.current ? [place] : old.includes(place) ? old : [...old, place]));
    lastVisit.current = visit;
    if (jump) return show(standing(path, place));
    if (live.current.index === place.index && live.current.lift === place.lift && !live.current.walking) return;

    // Long walks are faster, so the player never waits more than about 2 seconds
    const speed = Math.max(60, Math.abs(place.index - live.current.index) / 2);
    let request = 0, before = performance.now(), walked = 0, stepped = 0;
    const tick = (now: number) => {
      const seconds = Math.min(0.1, (now - before) / 1000);
      before = now;
      walked += seconds;
      const old = live.current;
      const step = speed * seconds;
      let { index, lift } = old;
      if (index !== place.index && lift > 0) lift = toward(lift, 0, step * 2);
      else if (index !== place.index) index = toward(index, place.index, step);
      else lift = toward(lift, place.lift, step * 1.4);
      const arrived = index === place.index && lift === place.lift;

      const from = pointAt(old.index, old.lift), to = pointAt(index, lift);
      const goal = arrived || index === place.index ? { x: to.x + MIRA_GAP, y: to.y } : pointAt(index + 19);
      const dx = goal.x - old.mira.x, dy = goal.y - old.mira.y, distance = Math.hypot(dx, dy);
      const reach = Math.min(distance, step * 3.2);
      const mira = distance < 0.5 ? goal : { x: old.mira.x + (dx / distance) * reach, y: old.mira.y + (dy / distance) * reach };
      if (arrived && distance < 0.5) return show(standing(path, place));

      const frame = Math.floor(walked * 8) % 4;
      if (frame % 2 && frame !== stepped) playFootstep();
      stepped = frame;
      show({
        index, lift, mira, walking: true, frame,
        row: arrived ? 2 : to.x === from.x && to.y === from.y ? old.row : rowFor(to.x - from.x, to.y - from.y),
        miraRow: distance < 0.5 ? 3 : rowFor(dx, dy),
      });
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [path, place, visit]);

  const scale = size.width > 1000 ? Math.max(3, Math.ceil(size.width / MAP_WIDTH)) : 2;
  const viewWidth = size.width / scale, viewHeight = size.height / scale;
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
  const cameraFor = (p: Point) => ({
    x: clamp(p.x + 20 - viewWidth * (size.width > 760 ? 0.24 : 0.5), MAP_WIDTH - viewWidth),
    y: clamp(p.y + 24 - viewHeight, MAP_HEIGHT - viewHeight),
  });
  const player = pointAt(pose.index, pose.lift);
  const camera = cameraFor(player);
  const goal = pointAt(place.index, place.lift);
  const moving = pose.walking || pose.index !== place.index || pose.lift !== place.lift;
  const speechLeft = goal.x - cameraFor(goal).x > viewWidth / 2;
  const put = (p: Point) => ({ left: Math.round(p.x * scale), top: Math.round((p.y + 2) * scale), zIndex: Math.round(p.y) });

  return (
    <div className={`scene ${speechLeft ? "speech-left" : "speech-right"}`}>
      <div ref={picture} className="scene-picture" aria-hidden="true">
        <div className="scene-world" data-place={place.label} data-walking={moving} style={{
          width: MAP_WIDTH * scale, height: MAP_HEIGHT * scale,
          transform: `translate3d(${-Math.round(camera.x * scale)}px, ${-Math.round(camera.y * scale)}px, 0)`,
        }}>
          <PlacePicture layout={world.layout} doneIds={doneIds} />
          {showNames && visited.map((v) => {
            const p = pointAt(v.index, v.lift);
            return <span key={v.label} className={`place-name ${v === place && !moving ? "here" : ""}`} style={{ left: p.x * scale, top: (p.y + 6) * scale }}>{v.label}</span>;
          })}
          <div className="person" style={put(player)}><CharacterSprite look={look} scale={scale} row={pose.row} frame={pose.frame} happy={happy && !moving} /></div>
          <div className="person" style={put(pose.mira)}><CharacterSprite look="mira" scale={scale} row={pose.miraRow} frame={pose.frame} /></div>
        </div>
      </div>
      {children}
    </div>
  );
}
