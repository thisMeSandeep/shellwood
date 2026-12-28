import type { Place } from "../placeTypes.ts";
import { minesLayout, stagePositions } from "./layout.ts";
import { minesStages } from "./stages.ts";

export const mines: Place = {
  id: "mines",
  name: "Mines",
  module: "Storage and Archives",
  layout: minesLayout,
  stages: minesStages,
  directories: {
    "/": { label: "/", at: { x: 84, y: 650 } },
    "/home": { label: "home", at: { x: 110, y: 650 } },
    "/home/player": { label: "~", at: { x: 140, y: 650 } },
    "/home/player/mines": { label: "mines", at: { x: 210, y: 650 } },
    "/home/player/mines/board": { label: "board", at: stagePositions["mine-df"] },
    "/home/player/mines/tunnels": { label: "tunnels", at: stagePositions["mine-du"] },
    "/home/player/mines/drill": { label: "drill", at: stagePositions["mine-free"] },
    "/home/player/mines/press": { label: "press", at: stagePositions["mine-gzip"] },
    "/home/player/mines/chest": { label: "chest", at: stagePositions["mine-open"] },
    "/home/player/mines/cart": { label: "cart", at: stagePositions["mine-pack"] },
    "/home/player/mines/lift": { label: "lift", at: stagePositions["mine-room"] },
  },
  finishedLine: "Look around, {name}! The lift is running, the crystals are shining, and the mine has room for a hundred years.",
};
