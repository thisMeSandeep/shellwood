import { describe, expect, it } from "vitest";
import { villageStages } from "../../src/content/village/stages.ts";
import { placeStatus, stageStates } from "../../src/game/progress.ts";
import { places } from "../../src/content/openPlaces.ts";
import { countStars, earnedRewards, levelFor, titleFor, unpaidRewards } from "../../src/game/rewards.ts";
import { lightAt } from "../../src/game/timeOfDay.ts";

const [normal] = villageStages;
const final = villageStages.at(-1)!;
const perfect = { hintsUsed: 0, firstTryQuizIds: ["q1", "q2", "q3"] };
const sum = (items: { points: number; coins: number }[]) => [items.reduce((n, i) => n + i.points, 0), items.reduce((n, i) => n + i.coins, 0)];

describe("rewards", () => {
  it("pays the full amount for a perfect village", () => {
    expect(sum(earnedRewards(normal, perfect))).toEqual([100, 40]);
    expect(sum(villageStages.flatMap((s) => earnedRewards(s, perfect)))).toEqual([600, 260]);
    expect([levelFor(600), titleFor(600)]).toEqual([3, "Traveller"]);
  });
  it("pays only missing items on replay", () => {
    const first = earnedRewards(normal, { hintsUsed: 1, firstTryQuizIds: ["q1"] }).map((i) => i.id);
    expect(unpaidRewards(earnedRewards(normal, perfect), first).map((i) => i.id)).toEqual(["quiz:q2", "quiz:q3", "noHints"]);
    expect(unpaidRewards(earnedRewards(normal, perfect), earnedRewards(normal, perfect).map((i) => i.id))).toEqual([]);
  });
  it("counts stars", () => {
    expect(countStars(normal, perfect)).toBe(3);
    expect(countStars(normal, { ...perfect, hintsUsed: 1 })).toBe(2);
    expect(countStars(normal, { hintsUsed: 0, firstTryQuizIds: [] })).toBe(2);
    expect(countStars(normal, { hintsUsed: 2, firstTryQuizIds: ["q1"] })).toBe(1);
    expect([0, 1, 2].map((hintsUsed) => countStars(final, { hintsUsed, firstTryQuizIds: [] }))).toEqual([3, 2, 1]);
  });
});

it("unlocks one stage at a time", () => {
  const states = stageStates(["a", "b", "c"], { a: 2 });
  expect([states.a.state, states.b.state, states.c.state]).toEqual(["completed", "current", "locked"]);
});

it("follows the clock", () => {
  const at = (h: number) => lightAt("automatic", new Date(2026, 0, 1, h));
  expect(at(12).color).toEqual([255, 255, 255]);
  expect(at(18).color).toEqual([0xff, 0xc9, 0xa0]);
  expect(at(23)).toEqual(lightAt("night"));
});

it("opens a place when the place before it is finished", () => {
  const all = (stars: Record<string, number>) => Object.assign({}, ...places.map((p) => stageStates(p.stages.map((s) => s.id), stars)));
  const done = (count: number) => Object.fromEntries(places.slice(0, count).flatMap((p) => p.stages.map((s) => [s.id, 3])));
  const statuses = (count: number) => [0, 1, 2].map((i) => placeStatus(places, i, all(done(count))));
  expect(statuses(0)).toEqual(["open", "locked", "comingSoon"]);
  expect(statuses(1)).toEqual(["open", "open", "comingSoon"]);
  expect(statuses(2)).toEqual(["open", "open", "comingSoon"]);
});
