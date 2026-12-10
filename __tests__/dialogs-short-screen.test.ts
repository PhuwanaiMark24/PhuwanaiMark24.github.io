// The four small dialogs on a short screen (650 and 667 px high). The browser is
// not used: the CSS tokens are read from globals.css, the sizes are worked out
// the way the browser would, and the class names are checked.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("app/globals.css", "utf8");
const files = ["PhotoGalleryDialog", "BookDialog", "RoomDialog", "CertificateDialog"];
const source = (name: string) => readFileSync(`components/story/${name}.tsx`, "utf8");
const rem = 16;

test("no dialog can be taller than the visible screen, and each one scrolls inside itself", () => {
  for (const name of files) {
    const dialog = source(name).match(/<dialog[\s\S]*?className="([^"]+)"/)![1];
    expect(dialog, name).toContain("max-h-dvh");
    expect(dialog, name).not.toContain("max-h-full");
    expect(dialog, name).toContain("overflow-y-auto");
    // The padding is inside the height (border-box), so p-4 cannot push it over.
    expect(dialog, name).not.toContain("h-screen");
  }
});

test("the pictures are sized in dvh from what is left of the screen", () => {
  expect(css).toMatch(/--spacing-gallery-h:\s*clamp\(12rem, calc\(100dvh - 18rem\), 70dvh\)/);
  expect(css).toMatch(/--spacing-book-cover-max-h:\s*max\(12rem, calc\(100dvh - 24rem\)\)/);
  expect(css).toMatch(/--spacing-cert-photo-h:\s*max\(10rem, calc\(100dvh - 12rem\)\)/);
  expect(css).toMatch(/--spacing-room-photo-h:\s*40dvh/);
  expect(css).not.toMatch(/--spacing-gallery-h:[^;]*[0-9]vh/);
});

test("on 650 and 667 px screens the gallery fits: title + picture + buttons + paddings <= the screen", () => {
  const galleryH = (screen: number) => Math.min(Math.max(12 * rem, screen - 18 * rem), 0.7 * screen);
  // Dialog padding 32, panel padding 32, title row about 80, two gaps of 16,
  // button row 48 + counter about 24, caption about 32.
  const around = 32 + 32 + 80 + 16 + 16 + 72 + 32;
  for (const screen of [650, 667, 720, 844]) {
    expect(galleryH(screen) + around, `${screen}`).toBeLessThanOrEqual(screen);
  }
  // The old height (70vh) did not fit at 650: 455 + 280 > 650.
  expect(0.7 * 650 + around).toBeGreaterThan(650);
});

test("the close button stays on the screen when the dialog scrolls (sticky)", () => {
  expect(source("PhotoGalleryDialog")).toMatch(/sticky top-0 z-10 flex items-start justify-between/);
  expect(source("RoomDialog")).toMatch(/sticky top-0 z-10 flex items-start justify-between/);
  expect(source("BookDialog")).toMatch(/sticky top-4 z-10[^"]*flex h-0 justify-end/);
  expect(source("BookDialog")).not.toContain("absolute right-4 top-4");
  expect(source("CertificateDialog")).toMatch(/sticky bottom-0/);
});
