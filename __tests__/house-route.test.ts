// The hidden /house route: noindex and nofollow, no link to it, nothing server
// side added, and the smoke model folder stays out of git.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { metadata } from "@/app/house/page";

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

test("/house is noindex and nofollow", () => {
  expect(metadata.robots).toMatchObject({ index: false, follow: false });
});

test("no page, component or content file links to /house", () => {
  const files = [
    ...sourceFiles("app"),
    ...sourceFiles("components"),
    ...sourceFiles("content"),
  ].filter((file) => !/[\\/](house)[\\/]/.test(file));
  expect(files.length).toBeGreaterThan(20);
  const linking = files.filter((file) => /["'`]\/house(["'`/?#])/.test(readFileSync(file, "utf8")));
  expect(linking).toEqual([]);
});

test("v3 adds no Route Handler or middleware", () => {
  const files = sourceFiles("app").map((file) => file.replaceAll("\\", "/"));
  expect(files.filter((file) => /\/route\.(ts|tsx)$/.test(file))).toEqual([]);
  expect(files.filter((file) => /(^|\/)middleware\.(ts|tsx)$/.test(file))).toEqual([]);
});

test("the smoke model folder is in .gitignore", () => {
  expect(readFileSync(".gitignore", "utf8")).toMatch(/^\/public\/house\/_dev\/$/m);
});
