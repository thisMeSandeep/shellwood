import type { Place } from "../content/placeTypes.ts";

export type StageState = "locked" | "current" | "completed";
export type StageStates = Record<string, { state: StageState; stars: number }>;
export type PlaceStatus = "open" | "locked" | "comingSoon";

/** Locked and unlocked states come from the completed stages; they are never saved. "openAll" is for testing: nothing is locked. */
export function stageStates(stageIds: string[], stars: Record<string, number>, openAll = false): StageStates {
  const next = stageIds.find((id) => !stars[id]);
  return Object.fromEntries(
    stageIds.map((id) => [id, { state: stars[id] ? "completed" : openAll || id === next ? "current" : "locked", stars: stars[id] ?? 0 }] as const),
  );
}

export const isFinished = (place: Place, states: StageStates): boolean => place.stages.every((s) => states[s.id].state === "completed");

/** A place opens when the place before it is finished. A place that is not built yet is coming soon. */
export function placeStatus(places: Place[], index: number, states: StageStates, openAll = false): PlaceStatus {
  if (!openAll && index > 0 && (!places[index - 1] || !isFinished(places[index - 1], states))) return places[index] ? "locked" : "comingSoon";
  return places[index] ? "open" : "comingSoon";
}
