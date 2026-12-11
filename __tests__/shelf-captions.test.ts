// The captions and alt texts of the nine photos in the three shelf frames.
import { expect, test } from "vitest";
import { shelfFrames } from "@/content/story";

const captions = shelfFrames.map((frame) => frame.photos.map((photo) => photo.caption));

test("the nine captions are exactly what the Owner wrote", () => {
  expect(captions).toEqual([
    ["Graduation day", "Fun with friends", "The last photo of graduation day, inside the CRU grounds"],
    [
      "Next step, Phuwanai Aphichitpongchai",
      "Hello Computer Engineering World 2026",
      "Friday Activity, a tour of the CPF factory, which makes ready-to-eat processed food",
    ],
    [
      "AI Hackathon, Route Optimization 2026",
      "Wiring a circuit",
      "Getting to know juniors from my old school, and congratulations to them on their award",
    ],
  ]);
});

test("no caption or alt has a colon, a mark, the word winner or won, and no alt repeats its caption", () => {
  for (const frame of shelfFrames) {
    for (const photo of frame.photos) {
      for (const text of [photo.caption, photo.alt]) {
        expect(text).toBeTruthy();
        expect(text).not.toContain(":");
        expect(text).not.toMatch(/[*_]/);
        expect(text).not.toMatch(/\b(winner|won|win)\b/i);
      }
      expect(photo.alt).not.toBe(photo.caption);
    }
  }
});
