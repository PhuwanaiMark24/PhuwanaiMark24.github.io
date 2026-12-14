// The Owner's rule: no ":" in the words of the site. This walks every string
// in content/*.ts (and calls the little functions that build a label) and fails
// if one has a colon. The only strings allowed to have one are web addresses.
import { expect, test } from "vitest";
import * as about from "@/content/about";
import * as admin from "@/content/admin";
import * as contact from "@/content/contact";
import * as privacy from "@/content/privacy";
import * as projects from "@/content/projects";
import * as site from "@/content/site";
import * as story from "@/content/story";

// Links, not words: "https://...", "mailto:...", "tel:...".
const address = /^(https?|mailto|tel):/;

function strings(value: unknown, path: string, out: { path: string; text: string }[]) {
  if (typeof value === "string") out.push({ path, text: value });
  else if (typeof value === "function") {
    // A label builder such as `frameButtonLabel(frame)` or `galleryLabels.position(0, 3)`.
    try {
      const result = (value as (...args: unknown[]) => unknown)(
        { title: "Title" },
        3,
      );
      if (typeof result === "string") out.push({ path: `${path}()`, text: result });
    } catch {
      // Not a label builder.
    }
  } else if (Array.isArray(value)) value.forEach((item, index) => strings(item, `${path}[${index}]`, out));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) strings(item, `${path}.${key}`, out);
  }
}

test("no string in content/*.ts has a colon (web addresses excepted)", () => {
  const found: { path: string; text: string }[] = [];
  const modules = { about, admin, contact, privacy, projects, site, story };
  for (const [name, module] of Object.entries(modules)) strings({ ...module }, name, found);
  expect(found.length).toBeGreaterThan(100);
  const withColon = found.filter((item) => item.text.includes(":") && !address.test(item.text));
  expect(withColon.map((item) => `${item.path}: ${item.text}`)).toEqual([]);
});

test("the fields that may hold a colon are only web addresses", () => {
  const found: { path: string; text: string }[] = [];
  strings({ ...site }, "site", found);
  const allowed = found.filter((item) => item.text.includes(":"));
  expect(allowed.every((item) => address.test(item.text))).toBe(true);
});
