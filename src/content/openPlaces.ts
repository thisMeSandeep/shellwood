import type { Place } from "./placeTypes.ts";
import { village } from "./village/place.ts";
import { workshop } from "./workshop/place.ts";

/** Places that can be played, in order. The ids match the world map. */
export const places: Place[] = [village, workshop];
