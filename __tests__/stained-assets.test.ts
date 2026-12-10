// The eleven stained glass pictures (tickets 21 and 27) are really in public/,
// are at most 360 KB, and are the size content/story.ts says.
import { expect, test } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { stainedFrames } from "@/content/story";

// The size of a WebP file, read from its header (as in shelf-assets.test.ts).
function webpSize(file: string) {
  const bytes = readFileSync(file);
  expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
  expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
  const kind = bytes.toString("ascii", 12, 16);
  if (kind === "VP8X") return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  expect(kind).toBe("VP8 ");
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

test("there are eleven pictures, named stained-1 to stained-11 in story order", () => {
  expect(stainedFrames.map((frame) => frame.src)).toEqual(
    Array.from({ length: 11 }, (_, index) => `/story/stained/stained-${index + 1}.webp`),
  );
});

test.each(stainedFrames.map((frame) => [frame.src, frame] as const))(
  "%s exists, is at most 360 KB and is the size content/story.ts says",
  (_src, frame) => {
    const file = `public${frame.src}`;
    expect(statSync(file).size).toBeLessThanOrEqual(360 * 1000);
    expect(webpSize(file)).toEqual({ width: frame.width, height: frame.height });
    expect({ width: frame.width, height: frame.height }).toEqual({ width: 2048, height: 1143 });
  },
);

test("the descriptions name no game, character or brand and have no colon", () => {
  for (const frame of stainedFrames) {
    expect(frame.desc.length).toBeGreaterThan(20);
    expect(frame.desc).not.toMatch(/palworld|pokemon|nintendo|sony|xbox|playstation|logo/i);
    expect(frame.desc).not.toContain(":");
  }
});
