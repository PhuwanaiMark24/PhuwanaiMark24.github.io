// The home page (the story), rendered to HTML on the server, the way a
// search engine or a Visitor without scripts receives it.
import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home, { metadata } from "@/app/(story)/page";
import { chapters } from "@/components/story/chapters";
import { site } from "@/content/site";

const html = renderToStaticMarkup(<Home />);

test("the page has one level-1 heading with the Owner's name", () => {
  expect(html.match(/<h1[ >]/g)).toHaveLength(1);
  expect(html).toContain(`>${site.name}</h1>`);
});

test("the server HTML has a readable heading for every chapter", () => {
  for (const chapter of chapters) {
    expect(html).toContain(chapter.name.replace(/'/g, "&#x27;"));
  }
});

test("a noscript block links to the plain page at /skip", () => {
  const noscript = html.match(/<noscript>[\s\S]*?<\/noscript>/)?.[0] ?? "";
  expect(noscript).toContain('href="/skip"');
});

// Open Graph: what a chat app or social site shows when the link is shared.
// metadataBase turns the relative image path into a full URL.
test("Open Graph: title, description, type and a room image, with the Production URL as base", () => {
  const og = metadata.openGraph as { title: string; description: string; type: string; images: { url: string; alt: string }[] };
  expect(og.title).toBe(`${site.name} — ${site.role}`);
  expect(og.description).toBe(site.tagline);
  expect(og.type).toBe("website");
  expect(og.images[0].url).toBe("/story/rooms/room-1-morning.webp");
  expect(og.images[0].alt.length).toBeGreaterThan(10);
  expect(String(metadata.metadataBase)).toBe(`${site.url}/`);
  expect(site.url).not.toContain("[[TODO");
});
