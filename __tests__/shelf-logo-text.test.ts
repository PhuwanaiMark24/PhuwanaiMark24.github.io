// The CEDT frame in the middle of the shelf is described with the Owner's name.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { shelfLogo } from "@/content/story";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

test("the new sentence is exact, and the old one is nowhere in the app, components or content", () => {
  expect(shelfLogo.description).toBe(
    "I am Phuwanai Aphichitpongchai, studying CEDT, Computer Engineering, at Chulalongkorn University.",
  );
  expect(shelfLogo.description).not.toContain(":");
  expect(shelfLogo.alt).toBe("CEDT, Computer Engineering and Digital Technology");
  for (const path of ["app", "components", "content"].flatMap(files)) {
    expect(readFileSync(path, "utf8"), path).not.toMatch(/frame in the middle of the shelf/i);
  }
  expect(readFileSync("app/details/page.tsx", "utf8")).toContain("shelfLogo.description");
});
