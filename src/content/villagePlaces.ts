import { type Point, nearestIndex, smoothPath } from "../map/path.ts";
import { entrance, pathCorners, stagePositions } from "./villageLayout.ts";

/** Where each directory is in the village, so that cd can move the character there. */
export interface DirectoryPlace {
  label: string;
  index: number; // position on the main path
  lift: number; // art pixels above the path, for places beside it
}

const corners = [...entrance];
for (const [id, position] of Object.entries(stagePositions)) corners.push(...pathCorners[id], position);
export const villagePath: Point[] = smoothPath(corners);

const at = (stageId: string) => nearestIndex(villagePath, stagePositions[stageId]);

const places: Record<string, DirectoryPlace> = {
  "/": { label: "/", index: 20, lift: 0 },
  "/home": { label: "home", index: 48, lift: 0 },
  "/home/player": { label: "~", index: at("nav-pwd"), lift: 0 },
  "/home/player/village": { label: "village", index: at("nav-ls"), lift: 0 },
  "/home/player/village/market": { label: "market", index: at("nav-cd"), lift: 0 },
  "/home/player/village/well": { label: "well", index: at("nav-parent"), lift: 0 },
  "/home/player/village/hall": { label: "hall", index: at("nav-letter"), lift: 0 },
  "/home/player/village/hall/archive": { label: "archive", index: at("nav-letter"), lift: 30 },
};

/** The place of a directory. An unknown directory uses its nearest known parent. */
export function placeOf(directory: string): DirectoryPlace {
  let path = directory;
  while (!places[path]) path = path.slice(0, path.lastIndexOf("/")) || "/";
  return places[path];
}
