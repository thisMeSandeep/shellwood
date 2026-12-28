import type { Place } from "../placeTypes.ts";
import { libraryLayout, stagePositions } from "./layout.ts";
import { libraryStages } from "./stages.ts";

export const library: Place = {
  id: "library",
  name: "Library",
  module: "Reading and Searching",
  layout: libraryLayout,
  stages: libraryStages,
  directories: {
    "/": { label: "/", at: { x: 190, y: 800 } },
    "/home": { label: "home", at: { x: 192, y: 766 } },
    "/home/player": { label: "~", at: { x: 196, y: 720 } },
    "/home/player/library": { label: "library", at: stagePositions["lib-shelves"] },
    "/home/player/library/desk": { label: "desk", at: stagePositions["lib-cat"] },
    "/home/player/library/stand": { label: "stand", at: stagePositions["lib-less"] },
    "/home/player/library/corners": { label: "corners", at: stagePositions["lib-grep"] },
    "/home/player/library/corners/clock": { label: "clock", at: stagePositions["lib-man"] },
    "/home/player/library/shelves": { label: "shelves", at: stagePositions["lib-find"] },
    "/home/player/library/secret-room": { label: "secret-room", at: stagePositions["lib-man"] },
    "/home/player/library/book-of-lights": { label: "book-of-lights", at: stagePositions["lib-page"] },
  },
  finishedLine: "Look up, {name}. The great lamp is burning again, and every window is bright. People can read here tonight, thanks to you.",
};
