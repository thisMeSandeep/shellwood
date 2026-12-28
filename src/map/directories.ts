import type { Layout, Place } from "../content/placeTypes.ts";
import { type Point, nearestIndex, smoothPath } from "./path.ts";

/** Where a directory is on the map. */
export interface DirectoryPlace {
  label: string;
  index: number; // position on the main path
  lift: number; // art pixels above the path, for places beside it
}

export function mainPath(layout: Layout): Point[] {
  const corners = [...layout.entrance];
  for (const [id, position] of Object.entries(layout.stagePositions)) corners.push(...layout.pathCorners[id], position);
  return smoothPath(corners);
}

export interface DirectoryMap {
  path: Point[];
  /** The place of a directory. An unknown directory uses its nearest known parent. */
  placeOf(directory: string): DirectoryPlace;
}

export function directoryMap(place: Place): DirectoryMap {
  const path = mainPath(place.layout);
  const places: Record<string, DirectoryPlace> = Object.fromEntries(
    Object.entries(place.directories).map(([directory, d]) => [directory, { label: d.label, index: nearestIndex(path, d.at), lift: d.lift ?? 0 }]),
  );
  return {
    path,
    placeOf(directory) {
      let current = directory;
      while (!places[current] && current !== "/") current = current.slice(0, current.lastIndexOf("/")) || "/";
      return places[current];
    },
  };
}
