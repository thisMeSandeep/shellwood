const images = new Map<string, Promise<HTMLImageElement>>();

/** Loads a picture from public/images once and keeps it. */
export function loadImage(name: string): Promise<HTMLImageElement> {
  let loading = images.get(name);
  if (!loading) {
    const image = new Image();
    image.src = `./images/${name}.png`;
    loading = image.decode().then(() => image);
    loading.catch(() => images.delete(name)); // try again next time
    images.set(name, loading);
  }
  return loading;
}
