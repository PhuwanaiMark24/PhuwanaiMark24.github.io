// The Owner's rule (10 Dec 2026): no game name anywhere on the site. This walks
// every string in content/*.ts and reads the pages and the story components.
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import * as about from "@/content/about";
import * as contact from "@/content/contact";
import * as privacy from "@/content/privacy";
import * as projects from "@/content/projects";
import * as site from "@/content/site";
import * as story from "@/content/story";
import { intoCards } from "@/content/story";

const name = new RegExp(["pal", "world"].join(""), "i");

function strings(value: unknown, out: string[]) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => strings(item, out));
}

test("no string in content/*.ts names a game", () => {
  const found: string[] = [];
  strings({ ...about, ...contact, ...privacy, ...projects, ...site, ...story }, found);
  expect(found.length).toBeGreaterThan(100);
  expect(found.filter((text) => name.test(text))).toEqual([]);
});

test("no source file of the story or the pages names a game", () => {
  const files = [
    ...readdirSync("components/story").map((file) => `components/story/${file}`),
    "app/details/page.tsx",
    "scripts/check-output.sh",
  ];
  for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(name);
});

test("the PLAYING card is the new line, in one place (content/story.ts), with no colon", () => {
  expect(intoCards[0]).toEqual({
    label: "PLAYING",
    text: "I like action RPGs where I catch monsters, fight, farm for hours, and build something new.",
  });
  expect(intoCards[0].text).not.toContain(":");
});
