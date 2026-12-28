export type TimeOfDay = "automatic" | "day" | "night";
type Rgb = [number, number, number];

const DAY: Rgb = [255, 255, 255];
const NIGHT: Rgb = [0x7f, 0x88, 0xb8];
const DAWN: Rgb = [0xff, 0xd8, 0xc0];
const DUSK: Rgb = [0xff, 0xc9, 0xa0];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;

/** Light colour for the map, and how strongly lamps glow (0 to 1). */
export function lightAt(setting: TimeOfDay, date = new Date()): { color: Rgb; glow: number } {
  if (setting === "day") return { color: DAY, glow: 0 };
  if (setting === "night") return { color: NIGHT, glow: 1 };
  const hour = date.getHours() + date.getMinutes() / 60;
  if (hour >= 7 && hour < 17) return { color: DAY, glow: 0 };
  if (hour >= 17 && hour < 19) {
    const t = (hour - 17) / 2;
    return { color: t < 0.5 ? mix(DAY, DUSK, t * 2) : mix(DUSK, NIGHT, t * 2 - 1), glow: t };
  }
  if (hour >= 5 && hour < 7) {
    const t = (hour - 5) / 2;
    return { color: t < 0.5 ? mix(NIGHT, DAWN, t * 2) : mix(DAWN, DAY, t * 2 - 1), glow: 1 - t };
  }
  return { color: NIGHT, glow: 1 };
}
