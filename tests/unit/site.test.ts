import { expect, it } from "vitest";
import { places } from "../../src/content/openPlaces.ts";
import { guideIndex, guides, site } from "../../src/content/site.ts";
import { headTags, homePage, sitePages } from "../../tools/site/pages.ts";

const address = "https://game.example/linux/";
const pages = sitePages(address), html = Object.entries(pages).filter(([path]) => path.endsWith(".html"));
const dataOf = (text: string) => JSON.parse(text.match(/<script type="application\/ld\+json">(.*)<\/script>/)![1])["@graph"] as Record<string, unknown>[];

it("has one guide for each place, in the same order", () => {
  expect(guides.map((g) => g.placeId)).toEqual(places.map((p) => p.id));
  expect(new Set(guides.map((g) => g.slug)).size).toBe(guides.length);
});

it("has titles and descriptions that fit in a search result", () => {
  const all = [site, guideIndex, ...guides];
  for (const { title, description } of all) {
    expect(title.length, title).toBeLessThanOrEqual(60);
    expect(description.length, description).toBeLessThanOrEqual(160);
    expect(description.length, description).toBeGreaterThan(110);
  }
  expect(new Set(all.map((p) => p.title)).size).toBe(all.length);
  expect(site.description).toContain(`${places.flatMap((p) => p.stages).length} small tasks`);
});

it("teaches every command of the game in the guides", () => {
  for (const [i, place] of places.entries()) {
    const text = pages[`learn/${guides[i].slug}/index.html`];
    for (const stage of place.stages.filter((s) => s.kind === "normal")) expect(text).toContain(`<section id="${stage.id}">`);
    expect(text).not.toMatch(/undefined|\{name\}|`/);
  }
});

it("writes every address with the address of the site", () => {
  for (const [path, text] of html) {
    const url = address + path.replace("index.html", "");
    expect(text).toContain(`<link rel="canonical" href="${url}" />`);
    expect(pages["sitemap.xml"]).toContain(`<loc>${url}</loc>`);
    expect(dataOf(text)[0]["@type"]).toBe("BreadcrumbList");
  }
  expect(pages["sitemap.xml"]).toContain(`<loc>${address}</loc>`);
  expect(pages["robots.txt"]).toContain(`Sitemap: ${address}sitemap.xml`);
  expect(dataOf(headTags(homePage(address), address)).map((d) => d.name)).toEqual(["Shellwood", "Shellwood"]);
});

it("leaves out what needs an address when there is none", () => {
  const without = sitePages(null);
  expect(without["sitemap.xml"]).toBeUndefined();
  expect(Object.values(without).join()).not.toMatch(/canonical|og:url|og:image|ld\+json|Sitemap/);
});
