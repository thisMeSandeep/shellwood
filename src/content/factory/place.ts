import type { Place } from "../placeTypes.ts";
import { factoryLayout, stagePositions } from "./layout.ts";
import { factoryStages } from "./stages.ts";

export const factory: Place = {
  id: "factory",
  name: "Factory",
  module: "Pipes and Text",
  layout: factoryLayout,
  stages: factoryStages,
  directories: {
    "/": { label: "/", at: { x: 20, y: 662 } },
    "/home": { label: "home", at: { x: 60, y: 660 } },
    "/home/player": { label: "~", at: { x: 104, y: 654 } },
    "/home/player/factory": { label: "factory", at: stagePositions["fac-cut"] },
    "/home/player/factory/labels": { label: "labels", at: stagePositions["fac-echo"] },
    "/home/player/factory/office": { label: "office", at: stagePositions["fac-pipe"] },
    "/home/player/factory/boxes": { label: "boxes", at: stagePositions["fac-count"] },
    "/home/player/factory/stamps": { label: "stamps", at: stagePositions["fac-history"] },
    "/home/player/factory/scales": { label: "scales", at: stagePositions["fac-sort"] },
    "/home/player/factory/belt": { label: "belt", at: stagePositions["fac-uniq"] },
    "/home/player/factory/reports": { label: "reports", at: stagePositions["fac-errors"] },
  },
  finishedLine: "Hear that whistle, {name}? Every machine is running, and the train is full of cherries. The Moon festival is saved!",
};
