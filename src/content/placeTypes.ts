import type { Point } from "../map/path.ts";
import type { Stage } from "./types.ts";

export const MAP_WIDTH = 1280;
export const MAP_HEIGHT = 800;

/** Something that changes when a stage is finished: it appears after "from" and disappears after "until". */
export interface Changing {
  from?: string;
  until?: string;
}

export interface MapObject extends Changing {
  image: string;
  frames?: string[]; // moving pictures, shown one after another on the map
  flat?: boolean; // lies on the ground, so everyone walks over it
  x: number; // centre of the bottom edge
  y: number;
}

/** Everything about a map that the art builder and the game share, in art pixels. */
export interface Layout {
  ground: string; // name of the background picture
  falling?: string; // picture that drifts from the gold, red and blossom trees; a leaf if missing
  entrance: Point[];
  stagePositions: Record<string, Point>;
  pathCorners: Record<string, Point[]>;
  exitPath: Point[];
  objects: MapObject[];
  lamps: (Point & Changing & { radius: number })[]; // places that glow at night
  chimneys: (Point & Changing)[];
  glints: Point[]; // sparkles on water
}

export interface Place {
  id: string;
  name: string;
  module: string;
  layout: Layout;
  stages: Stage[];
  /** Where each directory is on the map, so that cd can walk there. */
  directories: Record<string, { label: string; at: Point; lift?: number }>;
  finishedLine: string; // Mira says this on the map after the final task
}

export const isVisible = (item: Changing, isDone: (stageId: string) => boolean): boolean =>
  (!item.from || isDone(item.from)) && (!item.until || !isDone(item.until));
