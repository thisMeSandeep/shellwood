const RAINY_VISITS = 0.2;

/** Decides once for each visit to a place. Add ?rain=1 or ?rain=0 to the address to choose the weather while testing. */
export function willItRain(address = location.search, chance = Math.random(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches): boolean {
  if (calm) return false;
  const chosen = new URLSearchParams(address).get("rain");
  return chosen === null ? chance < RAINY_VISITS : chosen === "1";
}
