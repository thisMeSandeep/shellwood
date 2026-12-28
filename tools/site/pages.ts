// Writes the pages that search engines read: the guides, the sitemap and the head of every page.
import { GAME_NAME, GAME_TAGLINE } from "../../src/content/game.ts";
import { places } from "../../src/content/openPlaces.ts";
import type { Place } from "../../src/content/placeTypes.ts";
import { type Guide, guideIndex, guides, site } from "../../src/content/site.ts";
import type { Example } from "../../src/content/types.ts";

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
/** Text with `code` parts. */
const rich = (text: string) => text.split("`").map((part, i) => (i % 2 ? `<code>${escape(part)}</code>` : escape(part))).join("");
const placeOf = (guide: Guide) => places.find((p) => p.id === guide.placeId)!;
/** "head, tail" -> two pieces of code. The sign "|" is a command too. */
const commandsOf = (text: string) => text.split(", ").map((c) => `<code>${escape(c)}</code>`).join(" ");

interface Page {
  path: string; // from the root of the site, such as "learn/navigation/"
  title: string;
  description: string;
  image: string;
  data: object[]; // for schema.org
}

/** All tags that describe a page. Without the address of the site, the tags that need it are left out. */
export function headTags({ path, title, description, image, data }: Page, siteUrl: string | null): string {
  const url = (p: string) => new URL(p, siteUrl!).href;
  const meta = (key: "name" | "property", name: string, content: string) => `<meta ${key}="${name}" content="${escape(content)}" />`;
  return [
    `<title>${escape(title)}</title>`,
    meta("name", "description", description),
    siteUrl && `<link rel="canonical" href="${url(path)}" />`,
    meta("property", "og:type", path.split("/").length > 2 ? "article" : "website"),
    meta("property", "og:site_name", GAME_NAME),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:locale", "en"),
    siteUrl && meta("property", "og:url", url(path)),
    siteUrl && meta("property", "og:image", url(image)),
    siteUrl && meta("property", "og:image:width", "1200"),
    siteUrl && meta("property", "og:image:height", "630"),
    siteUrl && meta("property", "og:image:alt", title),
    meta("name", "twitter:card", "summary_large_image"),
    siteUrl && `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replaceAll("<", "\\u003c")}</script>`,
  ].filter(Boolean).join("\n    ");
}

const link = (siteUrl: string | null, path: string) => (siteUrl ? new URL(path, siteUrl).href : path);

export function homePage(siteUrl: string | null): Page {
  const url = link(siteUrl, "");
  return {
    path: "", title: site.title, description: site.description, image: "app/social.png",
    data: [
      { "@type": "WebSite", "@id": `${url}#site`, name: GAME_NAME, url, inLanguage: "en" },
      {
        "@type": ["VideoGame", "WebApplication"], "@id": `${url}#game`, name: GAME_NAME, alternativeHeadline: GAME_TAGLINE, url, description: site.description, inLanguage: "en",
        image: link(siteUrl, "app/social.png"), screenshot: link(siteUrl, "app/screen-wide-1.png"),
        genre: ["Educational", "Adventure"], playMode: "https://schema.org/SinglePlayer", gamePlatform: "Web browser", applicationCategory: "EducationalApplication", operatingSystem: "Any",
        isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        educationalLevel: "Beginner", learningResourceType: "Game", teaches: places.map((p) => `Linux: ${p.module}`),
      },
    ],
  };
}

export const icons = (base: string) => `<link rel="icon" type="image/png" sizes="192x192" href="${base}app/icon-192.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="${base}app/icon-32.png" />
    <link rel="apple-touch-icon" href="${base}app/icon-180.png" />
    <link rel="manifest" href="${base}manifest.webmanifest" />
    <meta name="theme-color" content="${site.color}" />
    <meta name="apple-mobile-web-app-title" content="${GAME_NAME}" />`;

export const manifest = () => JSON.stringify({
  name: `${GAME_NAME}: ${GAME_TAGLINE}`, short_name: GAME_NAME, description: site.description, lang: "en", dir: "ltr",
  start_url: "./", scope: "./", display: "standalone", background_color: site.background, theme_color: site.color, categories: ["education", "games"],
  icons: [
    { src: "app/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "app/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "app/icon-maskable-480.png", sizes: "480x480", type: "image/png", purpose: "maskable" },
  ],
  screenshots: [
    { src: "app/screen-wide-1.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "The world map" },
    { src: "app/screen-wide-2.png", sizes: "1280x800", type: "image/png", form_factor: "wide", label: "A stage with the terminal" },
    { src: "app/screen-narrow-1.png", sizes: "824x1648", type: "image/png", form_factor: "narrow", label: "The village" },
    { src: "app/screen-narrow-2.png", sizes: "824x1648", type: "image/png", form_factor: "narrow", label: "A stage with the terminal" },
  ],
}, null, 2);

function terminal({ command, output, directory = "/home/player" }: Example): string {
  const where = directory.replace(/^\/home\/player/, "~");
  return `<pre tabindex="0"><b>player:${escape(where)}$</b> ${escape(command)}${output ? `\n${escape(output)}` : ""}</pre>`;
}

function shell(page: Page, siteUrl: string | null, fonts: string, body: string): string {
  const base = "../".repeat(page.path.split("/").length - 1);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${headTags(page, siteUrl)}
    ${icons(base)}
    <style>${fonts}</style>
    <link rel="stylesheet" href="${base}learn/guide.css" />
  </head>
  <body>
    <header><a class="name" href="${base}">${GAME_NAME}</a><nav aria-label="Main"><a href="${base}learn/">All lessons</a><a class="play" href="${base}">Play the game</a></nav></header>
    <main>
${body}
    </main>
    <footer><p><a href="${base}">${GAME_NAME}</a> is a free browser game that teaches Linux commands.</p></footer>
  </body>
</html>
`;
}

const crumbs = (siteUrl: string | null, steps: [string, string][]) => ({
  "@type": "BreadcrumbList", itemListElement: steps.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: link(siteUrl, path) })),
});

function guideBody(guide: Guide, place: Place, index: number): string {
  const lessons = place.stages.filter((s) => s.kind === "normal"), recap = place.stages.at(-1)!.learn.recap ?? [];
  const before = guides[index - 1], after = guides[index + 1];
  return `      <p class="crumbs"><a href="../">Linux commands</a> / Lesson ${index + 1} of ${guides.length}</p>
      <h1>${escape(guide.title)}</h1>
      <p class="intro">${escape(guide.intro)}</p>
      <img src="../${guide.slug}.png" width="1200" height="630" alt="The ${escape(place.name)} in the game Shellwood, where you learn this lesson" />
      <nav class="contents" aria-label="In this lesson"><h2>In this lesson</h2><ul>
${lessons.map((s) => `        <li><a href="#${s.id}">${commandsOf(s.command)} ${escape(s.title)}</a></li>`).join("\n")}
      </ul></nav>
${lessons.map((s) => `      <section id="${s.id}">
        <h2>${escape(s.title)} ${commandsOf(s.command)}</h2>
${s.learn.lines.map((l) => `        <p>${rich(l)}</p>`).join("\n")}${s.learn.example ? `\n        ${terminal(s.learn.example)}` : ""}
      </section>`).join("\n")}
      <section id="summary">
        <h2>All commands of this lesson</h2>
        <table><thead><tr><th scope="col">Command</th><th scope="col">What it does</th></tr></thead><tbody>
${recap.map((r) => `          <tr><td><code>${escape(r.command)}</code></td><td>${rich(r.meaning)}</td></tr>`).join("\n")}
        </tbody></table>
      </section>
      <section class="call">
        <h2>Try it in the game</h2>
        <p>Reading is good, but typing is better. In the ${escape(place.name)} of Shellwood you use these commands to solve real tasks. ${rich(place.stages.at(-1)!.title)} is the last one.</p>
        <p><a class="play" href="../../">Play Shellwood for free</a></p>
      </section>
      <nav class="steps" aria-label="Other lessons">${before ? `<a rel="prev" href="../${before.slug}/">Before: ${escape(placeOf(before).module)}</a>` : "<span></span>"}${after ? `<a rel="next" href="../${after.slug}/">Next: ${escape(placeOf(after).module)}</a>` : "<span></span>"}</nav>`;
}

/** Path of the file -> its content. */
export function sitePages(siteUrl: string | null, fonts = ""): Record<string, string> {
  const files: Record<string, string> = {};
  const all = { path: "learn/", image: "app/social.png", title: guideIndex.title, description: guideIndex.description };
  files["learn/index.html"] = shell({
    ...all,
    data: [
      crumbs(siteUrl, [[GAME_NAME, ""], ["Linux commands", "learn/"]]),
      { "@type": "ItemList", name: guideIndex.title, itemListElement: guides.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.title, url: link(siteUrl, `learn/${g.slug}/`) })) },
    ],
  }, siteUrl, fonts, `      <h1>${escape(guideIndex.title)}</h1>
      <p class="intro">${escape(guideIndex.intro)}</p>
      <ol class="cards">
${guides.map((g, i) => `        <li><a href="${g.slug}/"><img src="${g.slug}-small.png" width="600" height="315" alt="" ${i < 1 ? 'fetchpriority="high"' : 'loading="lazy"'} /><h2>${escape(placeOf(g).module)}</h2></a><p>${escape(g.intro)}</p><p>${[...new Set(placeOf(g).stages.filter((s) => s.kind === "normal").flatMap((s) => s.command.split(", ")))].map((c) => `<code>${escape(c)}</code>`).join(" ")}</p></li>`).join("\n")}
      </ol>
      <section class="call"><h2>Learn them by playing</h2><p>All these commands are part of a free game. You type them in a safe terminal and help the people of a small island.</p><p><a class="play" href="../">Play Shellwood for free</a></p></section>`);
  guides.forEach((guide, i) => {
    const path = `learn/${guide.slug}/`, image = `learn/${guide.slug}.png`, place = placeOf(guide);
    files[`${path}index.html`] = shell({
      path, image, title: guide.title, description: guide.description,
      data: [
        crumbs(siteUrl, [[GAME_NAME, ""], ["Linux commands", "learn/"], [place.module, path]]),
        {
          "@type": ["TechArticle", "LearningResource"], headline: guide.title, description: guide.description, image: link(siteUrl, image), url: link(siteUrl, path), inLanguage: "en",
          educationalLevel: "Beginner", learningResourceType: "Tutorial", isAccessibleForFree: true, proficiencyLevel: "Beginner", isPartOf: { "@id": `${link(siteUrl, "")}#site` },
          teaches: place.stages.filter((s) => s.kind === "normal").flatMap((s) => s.command.split(", ")).map((c) => `The Linux command ${c}`),
        },
      ],
    }, siteUrl, fonts, guideBody(guide, place, i));
  });
  files["robots.txt"] = `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${link(siteUrl, "sitemap.xml")}\n` : ""}`;
  if (siteUrl) files["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", "learn/", ...guides.map((g) => `learn/${g.slug}/`)].map((p) => `  <url><loc>${link(siteUrl, p)}</loc></url>`).join("\n")}\n</urlset>\n`;
  files["manifest.webmanifest"] = manifest();
  return files;
}
