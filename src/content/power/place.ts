import type { Place } from "../placeTypes.ts";
import { powerLayout, stagePositions } from "./layout.ts";
import { powerStages } from "./stages.ts";

export const power: Place = {
  id: "power-station",
  name: "Power Station",
  module: "Processes",
  layout: powerLayout,
  stages: powerStages,
  directories: {
    "/": { label: "/", at: { x: 16, y: 500 } },
    "/home": { label: "home", at: { x: 52, y: 500 } },
    "/home/player": { label: "~", at: { x: 90, y: 500 } },
    "/home/player/power": { label: "power", at: { x: 244, y: 560 } },
    "/home/player/power/control": { label: "control", at: stagePositions["pow-ps"] },
    "/home/player/power/meters": { label: "meters", at: stagePositions["pow-top"] },
    "/home/player/power/tests": { label: "tests", at: stagePositions["pow-stop"] },
    "/home/player/power/windmills": { label: "windmills", at: stagePositions["pow-jobs"] },
    "/home/player/power/boiler": { label: "boiler", at: stagePositions["pow-kill"] },
    "/home/player/power/signals": { label: "signals", at: stagePositions["pow-env"] },
    "/home/player/power/office": { label: "office", at: stagePositions["pow-alias"] },
    "/home/player/power/hall": { label: "hall", at: stagePositions["pow-wheel"] },
  },
  finishedLine: "Every lamp on the island is steady again, {name}. You see what is running now, and you know what to stop.",
};
