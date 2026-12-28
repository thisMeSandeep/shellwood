import type { Place } from "../placeTypes.ts";
import { stagePositions, workshopLayout } from "./layout.ts";
import { workshopStages } from "./stages.ts";

export const workshop: Place = {
  id: "workshop",
  name: "Workshop",
  module: "File System",
  layout: workshopLayout,
  stages: workshopStages,
  directories: {
    "/": { label: "/", at: { x: 6, y: 446 } },
    "/home": { label: "home", at: { x: 50, y: 446 } },
    "/home/player": { label: "~", at: { x: 118, y: 446 } },
    "/home/player/workshop": { label: "workshop", at: stagePositions["fs-mkdir"] },
    "/home/player/workshop/shelves": { label: "shelves", at: stagePositions["fs-touch"] },
    "/home/player/workshop/signs": { label: "signs", at: stagePositions["fs-nano"] },
    "/home/player/workshop/paint": { label: "paint", at: stagePositions["fs-cp"] },
    "/home/player/workshop/tools": { label: "tools", at: stagePositions["fs-mv"] },
    "/home/player/workshop/floor": { label: "floor", at: stagePositions["fs-rm"] },
    "/home/player/workshop/plans": { label: "plans", at: stagePositions["fs-many"] },
  },
  finishedLine: "Look around, {name}. The lamps are lit, the saw is turning and the gate is open. The carpenter can work again, thanks to you.",
};
