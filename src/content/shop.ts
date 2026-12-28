export interface ShopItem {
  id: string;
  kind: "character" | "outfit";
  name: string;
  price: number; // 0: everyone owns it
  afterPlace?: string; // on sale once this place is finished
}

export const shopItems: ShopItem[] = [
  { id: "explorer-1", kind: "character", name: "Short brown hair", price: 0 },
  { id: "explorer-2", kind: "character", name: "Long dark hair", price: 0 },
  { id: "explorer-3", kind: "character", name: "Black hair and beard", price: 150 },
  { id: "explorer-4", kind: "character", name: "Red hair in a bun", price: 200 },
  { id: "traveller", kind: "outfit", name: "Traveller Clothes", price: 0 },
  { id: "ranger", kind: "outfit", name: "Forest Ranger", price: 100 },
  { id: "ninja", kind: "outfit", name: "Ninja", price: 150 },
  { id: "captain", kind: "outfit", name: "Ship Captain", price: 200 },
  { id: "carpenter", kind: "outfit", name: "Carpenter", price: 250, afterPlace: "workshop" },
  { id: "librarian", kind: "outfit", name: "Librarian", price: 300, afterPlace: "library" },
  { id: "engineer", kind: "outfit", name: "Engineer", price: 350, afterPlace: "factory" },
  { id: "knight", kind: "outfit", name: "Knight", price: 400, afterPlace: "castle" },
  { id: "inventor", kind: "outfit", name: "Inventor", price: 450, afterPlace: "power-station" },
  { id: "pirate", kind: "outfit", name: "Pirate", price: 500, afterPlace: "harbour" },
  { id: "miner", kind: "outfit", name: "Miner", price: 550, afterPlace: "mines" },
];
