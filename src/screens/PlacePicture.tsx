import { useEffect, useRef } from "react";
import { type Layout, MAP_HEIGHT, MAP_WIDTH, isVisible } from "../content/placeTypes.ts";
import { loadImage } from "../sprites/images.ts";

/** A still picture of a place as it looks now, drawn from its ground and its visible objects. */
export function PlacePicture({ layout, doneIds }: { layout: Layout; doneIds: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = doneIds.join();
  useEffect(() => {
    let closed = false;
    const finished = new Set(done.split(","));
    const objects = layout.objects.filter((o) => isVisible(o, (id) => finished.has(id))).sort((a, b) => Number(b.flat ?? false) - Number(a.flat ?? false) || a.y - b.y);
    Promise.all([loadImage(layout.ground), ...objects.map((o) => loadImage(o.image))]).then(([ground, ...images]) => {
      const context = canvas.current?.getContext("2d");
      if (closed || !context) return;
      context.drawImage(ground, 0, 0);
      images.forEach((image, i) => context.drawImage(image, Math.round(objects[i].x - image.width / 2), Math.round(objects[i].y - image.height + 1)));
    }).catch((error: unknown) => console.error("The scene picture could not load", error));
    return () => { closed = true; };
  }, [layout, done]);
  return <canvas ref={canvas} className="place-picture" width={MAP_WIDTH} height={MAP_HEIGHT} />;
}
