import Dexie, { type EntityTable } from "dexie";
import type { RewardItem, Stars } from "../game/rewards.ts";
import type { TimeOfDay } from "../game/timeOfDay.ts";

export interface PlayerRecord {
  id: "player";
  name: string;
  points: number;
  coins: number;
  characterId: string;
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
  timeOfDay: TimeOfDay;
}

export type SettingsChange = Partial<Pick<PlayerRecord, "musicVolume" | "effectsVolume" | "muted" | "timeOfDay">>;

export interface ProgressRecord {
  stageId: string;
  stars: Stars;
  paidRewards: string[];
}

export interface SaveData {
  player: PlayerRecord | null;
  progress: ProgressRecord[];
}

const database = new Dexie("shellwood") as Dexie & {
  player: EntityTable<PlayerRecord, "id">;
  progress: EntityTable<ProgressRecord, "stageId">;
};
database.version(1).stores({ player: "id", progress: "stageId" });

export async function loadSave(): Promise<SaveData> {
  return { player: (await database.player.get("player")) ?? null, progress: await database.progress.toArray() };
}

export async function savePlayer(player: PlayerRecord): Promise<void> {
  await database.player.put(player);
}

export async function saveSettings(settings: SettingsChange): Promise<void> {
  await database.player.update("player", settings);
}

/** Works out a finished stage. Pays only the rewards that were not paid before. */
export function applyCompletion(player: PlayerRecord, old: ProgressRecord | undefined, stageId: string, stars: Stars, earned: RewardItem[]) {
  const paid = old?.paidRewards ?? [];
  const items = earned.filter((item) => !paid.includes(item.id));
  return {
    items,
    player: {
      ...player,
      points: player.points + items.reduce((sum, i) => sum + i.points, 0),
      coins: player.coins + items.reduce((sum, i) => sum + i.coins, 0),
    },
    progress: { stageId, stars: Math.max(stars, old?.stars ?? 1) as Stars, paidRewards: [...paid, ...items.map((i) => i.id)] },
  };
}

export async function saveCompletion(stageId: string, stars: Stars, earned: RewardItem[]) {
  return database.transaction("rw", database.player, database.progress, async () => {
    const player = await database.player.get("player");
    if (!player) throw new Error("There is no saved player");
    const result = applyCompletion(player, await database.progress.get(stageId), stageId, stars, earned);
    await database.player.put(result.player);
    await database.progress.put(result.progress);
    return result;
  });
}

export async function resetSave(): Promise<void> {
  await database.transaction("rw", database.player, database.progress, async () => {
    await database.player.clear();
    await database.progress.clear();
  });
}
