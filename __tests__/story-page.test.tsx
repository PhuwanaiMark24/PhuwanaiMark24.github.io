// The home page (the story), rendered to HTML on the server, the way a
// search engine or a Visitor without scripts receives it.
import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "@/app/(story)/page";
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

test("a noscript block links to the plain page at /details", () => {
  const noscript = html.match(/<noscript>[\s\S]*?<\/noscript>/)?.[0] ?? "";
  expect(noscript).toContain('href="/details"');
});
