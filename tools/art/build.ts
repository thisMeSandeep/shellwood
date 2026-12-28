// Draws every image in the game and saves it to public/images. Run with: npm run art
import { mkdirSync, writeFileSync } from "node:fs";
import { villageLayout } from "../../src/content/village/layout.ts";
import { villageGround } from "./background.ts";
import { buildingImages } from "./buildings.ts";
import { Canvas } from "./canvas.ts";
import { castleGround, castleImages } from "./castle.ts";
import { characterSheets } from "./characters.ts";
import { factoryGround, factoryImages } from "./factory.ts";
import { harbourGround, harbourImages } from "./harbour.ts";
import { libraryGround, libraryImages } from "./library.ts";
import { markerImages } from "./markers.ts";
import { minesGround, minesImages } from "./mines.ts";
import { natureImages } from "./nature.ts";
import { powerGround, powerImages } from "./power.ts";
import { appIcons, guidePictures } from "./site.ts";
import { smallImages } from "./small.ts";
import { storyImages } from "./story.ts";
import { workshopGround, workshopImages } from "./workshop.ts";
import { world } from "./world.ts";

const out = new URL("../../public/images/", import.meta.url);
mkdirSync(out, { recursive: true });
const grounds: Record<string, Canvas> = {};
const save = (name: string, image: Canvas) => writeFileSync(new URL(`${name}.png`, out), image.toPng());

const objectImages = { ...natureImages(), ...smallImages(), ...buildingImages(), ...workshopImages(), ...libraryImages(), ...factoryImages(), ...castleImages(), ...powerImages(), ...harbourImages(), ...minesImages() };
for (const [name, image] of Object.entries({ ...objectImages, ...markerImages(), ...characterSheets(), ...storyImages() })) save(name, image);

save("world", world());
const ground = villageGround();
Object.assign(grounds, {
  village: ground, workshop: workshopGround(), "library-ground": libraryGround(), "factory-ground": factoryGround(), "castle-ground": castleGround(),
  "power-ground": powerGround(), "harbour-ground": harbourGround(), "mines-ground": minesGround(),
});
for (const [name, image] of Object.entries(grounds)) save(name, image);

// A still picture of the whole village, used behind the start screen.
const scene = new Canvas(ground.width, ground.height);
scene.draw(ground, 0, 0);
for (const o of [...villageLayout.objects].sort((a, b) => a.y - b.y)) {
  const image = objectImages[o.image];
  scene.draw(image, Math.round(o.x - image.width / 2), Math.round(o.y - image.height + 1));
}
save("village-scene", scene);

// Pictures outside the game: the icons, and one for each lesson
for (const [name, image] of Object.entries(appIcons())) save(`../app/${name}`, image);
for (const [name, image] of Object.entries(guidePictures(objectImages, grounds))) save(`../learn/${name}`, image);
