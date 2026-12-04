// Seam: the GitHub Pages redirect page (pages-redirect/index.html).
// CI deploys it as both index.html and 404.html (ticket 02).
import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";

const html = readFileSync("pages-redirect/index.html", "utf8");
const page = new DOMParser().parseFromString(html, "text/html");

// Runs the page's inline script with a fake `location`, as if the browser
// had opened `pathname` + `search` + `hash` on the old GitHub Pages URL.
// Returns the URL the script sends the Visitor to.
function redirectFrom(pathname: string, search = "", hash = "") {
  const replace = vi.fn();
  const script = page.querySelector("script")?.textContent ?? "";
  new Function("location", script)({ pathname, search, hash, replace });
  expect(replace).toHaveBeenCalledTimes(1);
  return replace.mock.calls[0][0];
}

test("an old deep path lands on the same path on Vercel", () => {
  expect(redirectFrom("/resume.pdf")).toBe(
    "https://phuwanai-mark24-github-io.vercel.app/resume.pdf",
  );
});

test("a Section link on the old home page keeps its hash", () => {
  expect(redirectFrom("/", "", "#projects")).toBe(
    "https://phuwanai-mark24-github-io.vercel.app/#projects",
  );
});

test("without JavaScript, a meta refresh still sends the Visitor to the Vercel home page", () => {
  const refresh = page.querySelector('meta[http-equiv="refresh"]');
  expect(refresh?.getAttribute("content")).toBe(
    "0; url=https://phuwanai-mark24-github-io.vercel.app/",
  );
});

test("search engines move to the Vercel URL: noindex plus a canonical link", () => {
  expect(page.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe(
    "noindex",
  );
  expect(page.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
    "https://phuwanai-mark24-github-io.vercel.app/",
  );
});

test("a query string is kept too", () => {
  expect(redirectFrom("/styleguide", "?ref=cv", "#color")).toBe(
    "https://phuwanai-mark24-github-io.vercel.app/styleguide?ref=cv#color",
  );
});
