// The icons of the app, and a picture of each finished place for its lesson.
import { isVisible } from "../../src/content/placeTypes.ts";
import { places } from "../../src/content/openPlaces.ts";
import { guides } from "../../src/content/site.ts";
import { Canvas, hash } from "./canvas.ts";

const NIGHT = ["#17282c", "#203a40", "#2b4c53"], INK = "#26160f", CREAM = "#fff3d2", LAMP = "#f9d768";
const leaves = ["#3c5a24", "#557a2e", "#74993a", "#97b64c"], bark = ["#5c3a22", "#7d5230"];

/** A tree with a prompt in it. `room` is the free space around it, because phones cut the corners off. */
function icon(room: number, corners: boolean): Canvas {
  const size = 32 + room * 2, c = new Canvas(size, size), m = size / 2;
  c.rect(0, 0, size, size, (x, y) => (corners && Math.min(x, size - 1 - x) + Math.min(y, size - 1 - y) < 3 ? null : y > m + 11 ? leaves[0] : NIGHT[y > m + 2 ? 1 : 0]));
  for (const [x, y] of [[4, 4], [27, 6], [2, 15], [29, 17], [8, 2]]) c.set(room + x, room + y, LAMP);
  c.rect(m - 3, m + 7, 6, 7, INK); c.rect(m - 2, m + 7, 4, 7, (x) => bark[x < m ? 1 : 0]);
  const crown: [number, number, number][] = [[-6, 1, 6], [5, 1, 6], [0, -5, 7], [-1, 3, 7]];
  for (const [x, y, r] of crown) c.ellipse(m - 0.5 + x, m - 1 + y, r + 1, r + 1, INK);
  for (const [x, y, r] of crown) c.ellipse(m - 0.5 + x, m - 1 + y, r, r, (px, py) => leaves[Math.max(0, Math.min(3, Math.round(1.6 - (px - m) / 11 - (py - m) / 9 + (hash(px >> 1, py >> 1, 4) - 0.5) * 0.9)))]);
  // The prompt: > and _
  const sign: [number, number][] = [[-7, -5], [-5, -3], [-3, -1], [-5, 1], [-7, 3]];
  for (const [x, y] of sign) c.rect(m + x - 1, m + y - 1, 4, 4, INK);
  c.rect(m, m + 2, 8, 4, INK);
  for (const [x, y] of sign) c.rect(m + x, m + y, 2, 2, CREAM);
  c.rect(m + 1, m + 3, 6, 2, LAMP);
  return c;
}

function bigger(image: Canvas, times: number): Canvas {
  const c = new Canvas(image.width * times, image.height * times);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) for (let k = 0; k < 4; k++) c.data[(y * c.width + x) * 4 + k] = image.data[(Math.floor(y / times) * image.width + Math.floor(x / times)) * 4 + k];
  return c;
}

export const appIcons = (): Record<string, Canvas> => ({
  "icon-32": icon(0, true), "icon-192": bigger(icon(0, true), 6), "icon-512": bigger(icon(0, true), 16),
  "icon-180": bigger(icon(2, false), 5), "icon-maskable-480": bigger(icon(4, false), 12),
});

/** Each place when all its stages are finished, and a smaller piece of it around the last stage. */
export function guidePictures(images: Record<string, Canvas>, grounds: Record<string, Canvas>): Record<string, Canvas> {
  return Object.fromEntries(guides.flatMap((guide) => {
    const { layout } = places.find((p) => p.id === guide.placeId)!, c = new Canvas(1200, 630), left = 40, top = 90;
    c.draw(grounds[layout.ground], -left, -top);
    for (const o of layout.objects.filter((o) => isVisible(o, () => true)).sort((a, b) => a.y - b.y)) { const image = images[o.image]; c.draw(image, Math.round(o.x - image.width / 2) - left, Math.round(o.y - image.height + 1) - top); }
    const small = new Canvas(600, 315), last = Object.values(layout.stagePositions).at(-1)!;
    const inside = (n: number, most: number) => Math.round(Math.max(0, Math.min(most, n)));
    small.draw(c, -inside(last.x - left - 300, 600), -inside(last.y - top - 235, 315));
    return [[guide.slug, c], [`${guide.slug}-small`, small]];
  }));
}
