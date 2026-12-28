import type { Place } from "../placeTypes.ts";
import { harbourLayout, stagePositions } from "./layout.ts";
import { harbourStages } from "./stages.ts";

export const harbour: Place = {
  id: "harbour",
  name: "Harbour",
  module: "Networking",
  layout: harbourLayout,
  stages: harbourStages,
  // After ssh, the player stands at the other computer: "lighthouse:" is every directory on the lighthouse
  directories: {
    "/": { label: "/", at: { x: 16, y: 640 } },
    "/home": { label: "home", at: { x: 48, y: 640 } },
    "/home/player": { label: "~", at: { x: 82, y: 640 } },
    "/home/player/harbour": { label: "harbour", at: { x: 268, y: 690 } },
    "/home/player/harbour/gate": { label: "gate", at: stagePositions["net-name"] },
    "/home/player/harbour/tower": { label: "tower", at: stagePositions["net-ping"] },
    "/home/player/harbour/weather": { label: "weather", at: stagePositions["net-curl"] },
    "/home/player/harbour/keeper": { label: "keeper", at: { x: 880, y: 676 } },
    "lighthouse:": { label: "lighthouse", at: stagePositions["net-ssh"] },
    "north-harbour:": { label: "north-harbour", at: { x: 930, y: 492 } },
    "/home/player/harbour/cargo": { label: "cargo", at: stagePositions["net-scp"] },
    "/home/player/harbour/office": { label: "office", at: stagePositions["net-connect"] },
  },
  finishedLine: "Listen, {name}! Ships are calling from the north, the east and the west. The whole island is awake! And do you see the little boat? It goes to the Mines, where they need you too.",
};
