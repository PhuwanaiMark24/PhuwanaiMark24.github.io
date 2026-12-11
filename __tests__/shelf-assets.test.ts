// Every picture that content/story.ts names for scene 3 is really in public/,
// is under 300 KB, and is the size the content says (the width and height are
// what next/image uses to reserve the space).
import { expect, test } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { book, shelfFrames, shelfLogo } from "@/content/story";

// The size of a WebP file, read from its header (lossy VP8, lossless VP8L or
// extended VP8X), so no image package is needed.
function webpSize(file: string) {
  const bytes = readFileSync(file);
  expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
  expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
  const kind = bytes.toString("ascii", 12, 16);
  if (kind === "VP8X") {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  expect(kind).toBe("VP8 ");
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

const pictures = [
  ...shelfFrames.flatMap((frame) => frame.photos),
  { src: book.src, width: book.width, height: book.height },
  shelfLogo,
];

test("there are nine frame photos, one cover and the CEDT logo", () => {
  expect(shelfFrames.map((frame) => frame.photos.length)).toEqual([3, 3, 3]);
  expect(pictures).toHaveLength(11);
});

test.each(pictures.map((picture) => [picture.src, picture] as const))(
  "%s exists, is at most 300 KB and is the size content/story.ts says",
  (_src, picture) => {
    const file = `public${picture.src}`;
    expect(statSync(file).size).toBeLessThanOrEqual(300 * 1024);
    expect(webpSize(file)).toEqual({ width: picture.width, height: picture.height });
  },
);

test("every photo has an alt text, and no word of the web copy says a prize was won", () => {
  const words = JSON.stringify([shelfFrames, book]);
  for (const photo of shelfFrames.flatMap((frame) => frame.photos)) expect(photo.alt.length).toBeGreaterThan(10);
  expect(words).not.toMatch(/winner|\bwon\b|\bwin\b|1st|first place|ชนะ|ที่ 1/i);
  expect(words).not.toContain("[[TODO");
});
