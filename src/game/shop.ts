import type { ShopItem } from "../content/shop.ts";

export interface Look {
  characterId: string;
  outfitId: string;
}

export type Offer = "owned" | "notYet" | "tooFewCoins" | "canBuy";

export function offerFor(item: ShopItem, coins: number, owned: string[], finishedPlaces: string[]): Offer {
  if (item.price === 0 || owned.includes(item.id)) return "owned";
  if (item.afterPlace && !finishedPlaces.includes(item.afterPlace)) return "notYet";
  return coins < item.price ? "tooFewCoins" : "canBuy";
}

export const lookWith = <T extends Look>(look: T, item: ShopItem): T =>
  (item.kind === "character" ? { ...look, characterId: item.id } : { ...look, outfitId: item.id });

/** The player after buying and putting on an item, or null when the sale is not allowed. */
export function applyPurchase<T extends Look & { coins: number }>(player: T, owned: string[], item: ShopItem): T | null {
  if (owned.includes(item.id) || player.coins < item.price) return null;
  return lookWith({ ...player, coins: player.coins - item.price }, item);
}
