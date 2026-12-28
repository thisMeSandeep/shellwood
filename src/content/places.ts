export interface WorldPlace {
  id: string;
  name: string;
  module: string;
  problem: string;
  x: number; // art pixels on the world map, at the bottom centre of the building
  y: number;
  status: "open" | "comingSoon";
}

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 300;

export const worldPlaces: WorldPlace[] = [
  { id: "village", name: "Village", module: "Navigation", x: 88, y: 226, status: "open", problem: "An important letter is lost, and you must learn to find your way around." },
  { id: "workshop", name: "Workshop", module: "File System", x: 172, y: 170, status: "comingSoon", problem: "The workshop's files are in the wrong places." },
  { id: "library", name: "Library", module: "Reading and Searching", x: 98, y: 108, status: "comingSoon", problem: "Important information is hidden in many books." },
  { id: "factory", name: "Factory", module: "Pipes and Text", x: 206, y: 82, status: "comingSoon", problem: "The machines must be connected to sort the goods." },
  { id: "castle", name: "Castle", module: "Permissions", x: 272, y: 180, status: "comingSoon", problem: "People cannot open the rooms they need." },
  { id: "power-station", name: "Power Station", module: "Processes", x: 336, y: 96, status: "comingSoon", problem: "Some machines will not stop." },
  { id: "harbour", name: "Harbour", module: "Networking", x: 396, y: 206, status: "comingSoon", problem: "Ships cannot contact other harbours." },
];
