export interface Point {
  x: number;
  y: number;
}

/** Turns path corners into a smooth line (Catmull-Rom) with a point about every 2 art pixels. */
export function smoothPath(corners: Point[]): Point[] {
  if (corners.length < 2) return [...corners];
  const result: Point[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const p0 = corners[i - 1] ?? corners[i];
    const p1 = corners[i];
    const p2 = corners[i + 1];
    const p3 = corners[i + 2] ?? p2;
    const steps = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const curve = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      result.push({ x: curve(p0.x, p1.x, p2.x, p3.x), y: curve(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  result.push(corners[corners.length - 1]);
  return result;
}

/** Index of the path point closest to a position. */
export function nearestIndex(path: Point[], target: Point): number {
  let best = 0;
  let bestDistance = Infinity;
  path.forEach((p, i) => {
    const distance = (p.x - target.x) ** 2 + (p.y - target.y) ** 2;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}
