import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readingTime, story } from "../../src/content/story.ts";
import { villageStages } from "../../src/content/village/stages.ts";
import { placeStatus, stageStates } from "../../src/game/progress.ts";
import { places } from "../../src/content/openPlaces.ts";
import { worldPlaces } from "../../src/content/places.ts";
import { countStars, earnedRewards, levelFor, titleFor, unpaidRewards } from "../../src/game/rewards.ts";
import { shopItems } from "../../src/content/shop.ts";
import { applyPurchase, offerFor } from "../../src/game/shop.ts";
import { willItRain } from "../../src/game/weather.ts";
import { lightAt } from "../../src/game/timeOfDay.ts";

const [normal] = villageStages;
const final = villageStages.at(-1)!;
const perfect = { hintsUsed: 0, firstTryQuizIds: ["q1", "q2", "q3"] };
const sum = (items: { points: number; coins: number }[]) => [items.reduce((n, i) => n + i.points, 0), items.reduce((n, i) => n + i.coins, 0)];

it("opens every built place and stage for testing", () => {
  const states = Object.assign({}, ...places.map((p) => stageStates(p.stages.map((s) => s.id), {}, true)));
  expect(new Set(Object.values(states).map((s) => (s as { state: string }).state))).toEqual(new Set(["current"]));
  expect(places.map((_, i) => placeStatus(places, i, states, true))).toEqual(places.map(() => "open"));
  expect(stageStates(["a", "b"], { b: 3 }, true).b).toEqual({ state: "completed", stars: 3 });
});

describe("rewards", () => {
  it("pays the full amount for a perfect village", () => {
    expect(sum(earnedRewards(normal, perfect, 1))).toEqual([100, 40]);
    expect(sum(villageStages.flatMap((s) => earnedRewards(s, perfect, 1)))).toEqual([600, 260]);
    expect([levelFor(600), titleFor(600)]).toEqual([3, "Traveller"]);
  });
  it("pays more in every module", () => {
    expect([1, 2, 7].map((n) => sum(earnedRewards(normal, perfect, n)))).toEqual([[100, 40], [125, 50], [250, 100]]);
    expect([1, 2, 7].map((n) => sum(earnedRewards(final, perfect, n)))).toEqual([[200, 100], [250, 125], [500, 250]]);
    const all = sum(places.flatMap((p, i) => p.stages.flatMap((s) => earnedRewards(s, perfect, i + 1))));
    expect([all, levelFor(all[0]), titleFor(all[0])]).toEqual([[10000, 4245], 41, "Master Explorer"]);
  });
  it("gives a title for each level", () => {
    expect([1, 2, 3, 6, 11, 17, 28].map((level) => titleFor((level - 1) * 250))).toEqual(["Newcomer", "Newcomer", "Traveller", "Explorer", "Pathfinder", "Trailblazer", "Master Explorer"]);
  });
  it("pays only missing items on replay", () => {
    const first = earnedRewards(normal, { hintsUsed: 1, firstTryQuizIds: ["q1"] }, 1).map((i) => i.id);
    expect(unpaidRewards(earnedRewards(normal, perfect, 1), first).map((i) => i.id)).toEqual(["quiz:q2", "quiz:q3", "noHints"]);
    expect(unpaidRewards(earnedRewards(normal, perfect, 1), earnedRewards(normal, perfect, 1).map((i) => i.id))).toEqual([]);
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
  const statuses = (count: number) => [0, 1, 2, 3, 4, 5, 6].map((i) => placeStatus(places, i, all(done(count))));
  expect(statuses(0)).toEqual(["open", "locked", "locked", "locked", "locked", "locked", "locked"]);
  expect(statuses(1)).toEqual(["open", "open", "locked", "locked", "locked", "locked", "locked"]);
  expect(statuses(2)).toEqual(["open", "open", "open", "locked", "locked", "locked", "locked"]);
  expect(statuses(6)).toEqual(Array(7).fill("open"));
});

it("has the same places in the world and in the game", () => {
  expect(places.map((p) => [p.id, p.name, p.module])).toEqual(worldPlaces.map((p) => [p.id, p.name, p.module]));
});

describe("shop", () => {
  const item = (id: string) => shopItems.find((i) => i.id === id)!;
  const player = { characterId: "explorer-1", outfitId: "traveller", coins: 150 };
  it("says what the player can do", () => {
    expect(offerFor(item("traveller"), 0, [], [])).toBe("owned");
    expect(offerFor(item("ninja"), 0, ["ninja"], [])).toBe("owned");
    expect(offerFor(item("ninja"), 149, [], [])).toBe("tooFewCoins");
    expect(offerFor(item("ninja"), 150, [], [])).toBe("canBuy");
    expect(offerFor(item("carpenter"), 999, [], ["village"])).toBe("notYet");
    expect(offerFor(item("carpenter"), 999, [], ["village", "workshop"])).toBe("canBuy");
  });
  it("takes the coins once and puts the item on", () => {
    expect(applyPurchase(player, [], item("ninja"))).toEqual({ characterId: "explorer-1", outfitId: "ninja", coins: 0 });
    expect(applyPurchase(player, [], item("explorer-3"))).toEqual({ characterId: "explorer-3", outfitId: "traveller", coins: 0 });
    expect(applyPurchase(player, ["ninja"], item("ninja"))).toBeNull();
    expect(applyPurchase(player, [], item("captain"))).toBeNull();
  });
});

it("rains in about one visit of five, and never with reduced motion", () => {
  expect(willItRain("", 0.19, false)).toBe(true);
  expect(willItRain("", 0.2, false)).toBe(false);
  expect(willItRain("?rain=1", 0.9, false)).toBe(true);
  expect(willItRain("?rain=0", 0, false)).toBe(false);
  expect(willItRain("?rain=1", 0, true)).toBe(false);
});

it("tells the story of Linux with pictures, short lines and enough time to read", () => {
  for (const { picture, text } of story) {
    for (const n of [1, 2, 3]) expect(existsSync(`public/images/story-${picture.name}-${n}.png`)).toBe(true);
    expect(text.length).toBeLessThanOrEqual(215);
    expect(text.split(" ").length / (readingTime(text) / 60)).toBeLessThan(170); // words in a minute
  }
  expect(story.at(-1)!.text).toContain("I believe in you");
});
