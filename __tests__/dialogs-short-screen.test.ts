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
  expect(css).toMatch(/--spacing-gallery-h:\s*clamp\(10rem, calc\(100dvh - 24rem\), 50dvh\)/);
  expect(css).toMatch(/--spacing-book-cover-max-h:\s*max\(12rem, calc\(100dvh - 24rem\)\)/);
  expect(css).toMatch(/--spacing-cert-photo-h:\s*max\(10rem, calc\(100dvh - 12rem\)\)/);
  expect(css).toMatch(/--spacing-room-photo-h:\s*40dvh/);
  expect(css).not.toMatch(/--spacing-gallery-h:[^;]*[0-9]vh/);
});

test("the gallery fits with its caption, with no scrolling, on 390x844, 1366x768 and short screens", () => {
  const galleryH = (screen: number) => Math.min(Math.max(10 * rem, screen - 24 * rem), 0.5 * screen);
  // Dialog padding 32, panel padding 32, title row about 80, two gaps of 16,
  // button row 48 + counter about 24, and a caption of up to three lines (about 100).
  const around = 32 + 32 + 80 + 16 + 16 + 72 + 100;
  for (const screen of [650, 667, 720, 768, 844]) {
    expect(galleryH(screen) + around, `${screen}`).toBeLessThanOrEqual(screen);
  }
  // The picture is about half of the screen on the two main sizes.
  expect(galleryH(844)).toBe(422);
  expect(galleryH(768)).toBe(384);
});

test("the gallery picture keeps its shape: it is limited by the box, never stretched", () => {
  const body = source("PhotoGalleryDialog");
  expect(body).toContain("h-gallery-h");
  expect(body).toContain("h-auto max-h-full w-auto max-w-full");
  expect(body).not.toMatch(/object-cover|h-full w-full/);
});

test("the close button stays on the screen when the dialog scrolls (sticky)", () => {
  expect(source("PhotoGalleryDialog")).toMatch(/sticky top-0 z-10 flex items-start justify-between/);
  expect(source("RoomDialog")).toMatch(/sticky top-0 z-10 flex items-start justify-between/);
  expect(source("BookDialog")).toMatch(/sticky top-4 z-10[^"]*flex h-0 justify-end/);
  expect(source("BookDialog")).not.toContain("absolute right-4 top-4");
  expect(source("CertificateDialog")).toMatch(/sticky bottom-0/);
});
