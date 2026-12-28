import type { Look } from "../game/shop.ts";
import { FRAME_HEIGHT, FRAME_WIDTH } from "./frames.ts";
import { loadImage } from "./images.ts";

const BLOCK = FRAME_HEIGHT * 4; // four directions
export const SHEET_WIDTH = FRAME_WIDTH * 4;

/** The pictures of a figure, from back to front. Each picture holds several blocks of four rows. */
export function lookLayers({ characterId, outfitId }: Look): { image: string; blocks: number; block: number }[] {
  const outfit = { image: outfitId === "traveller" ? `traveller-${characterId}` : `outfit-${outfitId}`, blocks: 3 };
  const person = { image: characterId, blocks: 2 };
  return [{ ...outfit, block: 0 }, { ...person, block: 0 }, { ...outfit, block: 1 }, { ...person, block: 1 }, { ...outfit, block: 2 }];
}

/** One sheet with the character already dressed, for the map. */
export async function dressedSheet(look: Look): Promise<HTMLCanvasElement> {
  const layers = lookLayers(look);
  const images = await Promise.all(layers.map((layer) => loadImage(layer.image)));
  const canvas = document.createElement("canvas");
  canvas.width = SHEET_WIDTH;
  canvas.height = BLOCK;
  const context = canvas.getContext("2d")!;
  layers.forEach((layer, i) => context.drawImage(images[i], 0, -layer.block * BLOCK));
  return canvas;
}
