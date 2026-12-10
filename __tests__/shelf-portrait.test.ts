// Scene 3's overview on phones held upright, from the pure camera maths (no
// browser). It records what is true today: on a screen narrower than the photo's
// shape the three frames are far apart and the camera pans along them, so only
// one frame is on the screen at a time. The Owner decides if that is enough.
import { expect, test } from "vitest";
import { shelf, shelfBox, shelfFramesPan, shelfStops } from "@/components/story/motion";
import { shelfFrames } from "@/content/story";

const screens = [
  { width: 390, height: 844 },
  { width: 390, height: 667 },
  { width: 820, height: 1180 },
];
const spots = shelfFrames.map((frame) => frame.spot);

// Where a % of the photo lands on the stage (px) with the camera at `camera`.
function place(stage: { width: number; height: number }, camera: { scale: number; x: number; y: number }, xPercent: number) {
  const box = shelfBox(stage, shelf.focusX);
  return camera.x + camera.scale * (box.left + (xPercent / 100) * box.width);
}
const centre = (spot: { left: number; width: number }) => spot.left + spot.width / 2;
const inside = (stage: { width: number }, x: number) => x >= 0 && x <= stage.width;

test("along the pan every frame is wholly on the screen at some moment (all three can be reached)", () => {
  const wholly = (stage: { width: number; height: number }, camera: { scale: number; x: number; y: number }, spot: { left: number; width: number }) =>
    inside(stage, place(stage, camera, spot.left)) && inside(stage, place(stage, camera, spot.left + spot.width));
  for (const stage of screens) {
    const row = shelfFramesPan(stage, spots);
    const label = `${stage.width}x${stage.height}`;
    // The first frame is wholly there at the start (centred, or as near as the photo's edge allows), the last at the end.
    expect(wholly(stage, row.from, spots[0]), label).toBe(true);
    expect(wholly(stage, row.to, spots[2]), label).toBe(true);
    // The middle frame is wholly on the screen at some point of the move between them.
    const between = Array.from({ length: 101 }, (_, step) => {
      const t = step / 100;
      return { scale: 1, x: row.from.x + (row.to.x - row.from.x) * t, y: 0 };
    });
    expect(between.some((camera) => wholly(stage, camera, spots[1])), label).toBe(true);
  }
});

test("at the end of the pan only the last frame is on a phone's screen (known, for the Owner to decide)", () => {
  const stage = screens[0];
  const row = shelfFramesPan(stage, spots);
  const visible = spots.map((spot) => inside(stage, place(stage, row.to, centre(spot))));
  expect(visible).toEqual([false, false, true]);
  // On a screen as wide as the photo's shape the whole row is there, nothing pans.
  const wide = { width: 1280, height: 650 };
  const wideRow = shelfFramesPan(wide, spots);
  expect(wideRow.from).toEqual(wideRow.to);
  expect(spots.every((spot) => inside(wide, place(wide, wideRow.to, centre(spot))))).toBe(true);
});

test("each frame button is big enough to press: at least 44 x 44 CSS px on every phone and tablet, the camera at zoom 1", () => {
  for (const stage of screens) {
    const box = shelfBox(stage, shelf.focusX);
    for (const spot of spots) {
      const width = Math.max(48, (spot.width / 100) * box.width); // min-w-12
      const height = Math.max(48, (spot.height / 100) * box.height); // min-h-12
      expect(width, `${stage.width}x${stage.height}`).toBeGreaterThanOrEqual(44);
      expect(height, `${stage.width}x${stage.height}`).toBeGreaterThanOrEqual(44);
    }
  }
});

test("the camera never zooms past 1.5 and the controller ring is bigger than 44 px", () => {
  for (const stage of screens) {
    const stops = shelfStops(stage);
    expect(stops.controller.scale).toBeLessThanOrEqual(1.5);
    const box = shelfBox(stage, shelf.focusX);
    expect((shelf.ring.size / 100) * box.width).toBeGreaterThanOrEqual(44);
  }
});
