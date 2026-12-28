import type { Place } from "../placeTypes.ts";
import { castleLayout, stagePositions } from "./layout.ts";
import { castleStages } from "./stages.ts";

export const castle: Place = {
  id: "castle",
  name: "Castle",
  module: "Permissions",
  layout: castleLayout,
  stages: castleStages,
  directories: {
    "/": { label: "/", at: { x: 20, y: 700 } },
    "/home": { label: "home", at: { x: 56, y: 698 } },
    "/home/player": { label: "~", at: { x: 92, y: 694 } },
    "/home/player/castle": { label: "castle", at: { x: 270, y: 352 } },
    "/home/player/castle/hall": { label: "hall", at: stagePositions["cas-read"] },
    "/home/player/castle/gate": { label: "gate", at: stagePositions["cas-run"] },
    "/home/player/castle/letters": { label: "letters", at: stagePositions["cas-who"] },
    "/home/player/castle/tower": { label: "tower", at: stagePositions["cas-number"] },
    "/home/player/castle/kitchen": { label: "kitchen", at: stagePositions["cas-owner"] },
    "/home/player/castle/rooms": { label: "rooms", at: stagePositions["cas-rooms"] },
  },
  finishedLine: "The flags are up and the great door is open. Now everyone has the right key, {name}, and nobody has too many.",
};
