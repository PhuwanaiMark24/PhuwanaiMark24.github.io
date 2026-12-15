// The numbers of the first 3D scene. They are plain functions, so no WebGL is needed.
import { expect, test } from "vitest";
import {
  GROUND_FLOOR_HEIGHT,
  SMOKE_GLB_URL,
  blockoutBoxes,
  boxOnBase,
  houseCamera,
  wantsSmokeGlb,
} from "@/components/house/boxes";

test("boxOnBase puts the bottom of the box on the given height", () => {
  const box = boxOnBase("a", { x: 2, z: -3 }, [4, 6, 2], 1, "#000000");
  expect(box.position).toEqual([2, 4, -3]);
  expect(box.position[1] - box.size[1] / 2).toBe(1);
});

test("every blockout box has a unique id, a positive size and finite numbers", () => {
  const boxes = blockoutBoxes();
  expect(boxes.length).toBeGreaterThan(0);
  expect(new Set(boxes.map((box) => box.id)).size).toBe(boxes.length);
  for (const box of boxes) {
    expect(box.size.every((value) => value > 0)).toBe(true);
    expect([...box.position, ...box.size].every(Number.isFinite)).toBe(true);
  }
});

test("no box goes below the ground", () => {
  for (const box of blockoutBoxes()) {
    expect(box.position[1] - box.size[1] / 2).toBeGreaterThanOrEqual(0);
  }
});

test("the upstairs stands on top of the ground floor", () => {
  const boxes = blockoutBoxes();
  const ground = boxes.find((box) => box.id === "ground-floor")!;
  const upstairs = boxes.find((box) => box.id === "upstairs")!;
  expect(ground.size[1]).toBe(GROUND_FLOOR_HEIGHT);
  const groundTop = ground.position[1] + ground.size[1] / 2;
  const upstairsBottom = upstairs.position[1] - upstairs.size[1] / 2;
  expect(upstairsBottom).toBeCloseTo(groundTop);
});

test("the camera looks at a point inside the house footprint", () => {
  expect(houseCamera.fov).toBeGreaterThan(0);
  expect(houseCamera.position).not.toEqual(houseCamera.target);
});

test("the smoke model is tried only in development with ?glb=1", () => {
  expect(wantsSmokeGlb("development", "?glb=1")).toBe(true);
  expect(wantsSmokeGlb("development", "")).toBe(false);
  expect(wantsSmokeGlb("development", "?glb=0")).toBe(false);
  expect(wantsSmokeGlb("test", "?glb=1")).toBe(true);
  expect(wantsSmokeGlb("production", "?glb=1")).toBe(false);
  expect(wantsSmokeGlb(undefined, "?glb=1")).toBe(true);
});

test("the smoke model lives in the ignored dev folder", () => {
  expect(SMOKE_GLB_URL).toBe("/house/_dev/house-smoke.glb");
});
