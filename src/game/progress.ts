export type StageState = "locked" | "current" | "completed";

/** Locked and unlocked states come from the completed stages; they are never saved. */
export function stageStates(stageIds: string[], stars: Record<string, number>): Record<string, { state: StageState; stars: number }> {
  const next = stageIds.find((id) => !stars[id]);
  return Object.fromEntries(
    stageIds.map((id) => [id, { state: stars[id] ? "completed" : id === next ? "current" : "locked", stars: stars[id] ?? 0 }] as const),
  );
}
