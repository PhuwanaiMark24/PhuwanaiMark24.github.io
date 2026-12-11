// The plain page moved from /skip to /details. The old link redirects, and no
// internal link points at /skip any more.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import nextConfig from "@/next.config";
import { metadata } from "@/app/details/page";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === ".next") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx|mjs|sh)$/.test(name) ? [path] : [];
  });
}

test("the page lives at app/details and app/skip is gone", () => {
  expect(existsSync("app/details/page.tsx")).toBe(true);
  expect(existsSync("app/skip")).toBe(false);
  expect(metadata.title).toBe("Skip the tour");
  const source = readFileSync("app/details/page.tsx", "utf8");
  // Static: no dynamic API, no revalidate, no force-dynamic.
  expect(source).not.toMatch(/force-dynamic|revalidate|cookies\(|headers\(|searchParams/);
});

test("/skip redirects to /details by next.config redirects (no middleware, no Route Handler)", async () => {
  const redirects = await nextConfig.redirects!();
  expect(redirects).toEqual([{ source: "/skip", destination: "/details", permanent: false }]);
  expect(existsSync("middleware.ts")).toBe(false);
  expect(existsSync("proxy.ts")).toBe(false);
  expect(existsSync("app/skip")).toBe(false);
});

test("no internal link, test or script points at /skip any more", () => {
  const allowed = new Set([join("__tests__", "details-route.test.ts"), join("next.config.ts")]);
  for (const path of ["app", "components", "content", "lib", "scripts", "__tests__"].flatMap(files)) {
    if (allowed.has(path)) continue;
    expect(readFileSync(path, "utf8"), path).not.toMatch(/["'`(]\/skip\b|app\/skip/);
  }
});
