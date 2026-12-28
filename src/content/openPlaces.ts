import { castle } from "./castle/place.ts";
import { factory } from "./factory/place.ts";
import { harbour } from "./harbour/place.ts";
import { mines } from "./mines/place.ts";
import type { Place } from "./placeTypes.ts";
import { library } from "./library/place.ts";
import { power } from "./power/place.ts";
import { village } from "./village/place.ts";
import { workshop } from "./workshop/place.ts";

/** All places, in order. The ids match the world map. */
export const places: Place[] = [village, workshop, library, factory, castle, power, harbour, mines];
