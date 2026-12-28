import type { Place } from "../placeTypes.ts";
import { stagePositions, villageLayout } from "./layout.ts";
import { villageStages } from "./stages.ts";

export const village: Place = {
  id: "village",
  name: "Village",
  module: "Navigation",
  layout: villageLayout,
  stages: villageStages,
  directories: {
    "/": { label: "/", at: { x: 6, y: 700 } },
    "/home": { label: "home", at: { x: 60, y: 694 } },
    "/home/player": { label: "~", at: stagePositions["nav-pwd"] },
    "/home/player/village": { label: "village", at: stagePositions["nav-ls"] },
    "/home/player/village/market": { label: "market", at: stagePositions["nav-cd"] },
    "/home/player/village/well": { label: "well", at: stagePositions["nav-parent"] },
    "/home/player/village/hall": { label: "hall", at: stagePositions["nav-letter"] },
    "/home/player/village/hall/archive": { label: "archive", at: stagePositions["nav-letter"], lift: 30 },
  },
  finishedLine: "The village is safe, {name}. Now cross the bridge: the Workshop needs you. Its files are in the wrong places.",
};
