// Draws every image in the game and saves it to public/images. Run with: npm run art
import { mkdirSync, writeFileSync } from "node:fs";
import { objects } from "../../src/content/villageLayout.ts";
import { background } from "./background.ts";
import { buildingImages } from "./buildings.ts";
import { Canvas } from "./canvas.ts";
import { characterSheets } from "./characters.ts";
import { markerImages } from "./markers.ts";
import { natureImages } from "./nature.ts";
import { smallImages } from "./small.ts";
import { world } from "./world.ts";

const out = new URL("../../public/images/", import.meta.url);
mkdirSync(out, { recursive: true });
const save = (name: string, image: Canvas) => writeFileSync(new URL(`${name}.png`, out), image.toPng());

const objectImages = { ...natureImages(), ...smallImages(), ...buildingImages() };
for (const [name, image] of Object.entries({ ...objectImages, ...markerImages(), ...characterSheets() })) save(name, image);

save("world", world());
const { ground } = background();
save("village", ground);

// A still picture of the whole map, used behind the guide during a stage.
const scene = new Canvas(ground.width, ground.height);
scene.draw(ground, 0, 0);
for (const o of [...objects].sort((a, b) => a.y - b.y)) {
  const image = objectImages[o.image];
  scene.draw(image, Math.round(o.x - image.width / 2), Math.round(o.y - image.height + 1));
}
save("village-scene", scene);
