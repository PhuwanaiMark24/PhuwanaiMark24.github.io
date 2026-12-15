// Every number of the first 3D scene lives here, in plain functions that need
// no WebGL, so tests can run them (CLAUDE.md, v3 rules). The Canvas files only
// read these values and draw them.

export type Vec3 = [number, number, number];

export type Box = {
  id: string;
  // Centre of the box in world units (1 unit is about 1 metre). y is up.
  position: Vec3;
  size: Vec3;
  color: string;
};

// A simple look and feel for the placeholder house. Real colours come from the
// baked textures later, so these hex values are only for the boxes.
const colors = {
  ground: "#2a2f3a",
  wall: "#8b93a3",
  upstairs: "#a3aabb",
  door: "#c58b4a",
};

// Build a box that stands on a given height. `x` and `z` are the centre on the
// ground, `baseY` is where the bottom of the box is, so the caller never has to
// remember "half the height" (that was an easy place to make a mistake).
export function boxOnBase(
  id: string,
  centre: { x: number; z: number },
  size: Vec3,
  baseY: number,
  color: string,
): Box {
  return {
    id,
    position: [centre.x, baseY + size[1] / 2, centre.z],
    size,
    color,
  };
}

export const GROUND_FLOOR_HEIGHT = 3;

// The placeholder house: a ground slab, a ground floor, an upstairs and a front
// door. It is only here until ticket 23 delivers the real house.
export function blockoutBoxes(): Box[] {
  const slab: Vec3 = [14, 0.2, 12];
  const groundFloor: Vec3 = [10, GROUND_FLOOR_HEIGHT, 8];
  const upstairs: Vec3 = [10, 2.8, 6];
  const door: Vec3 = [1.2, 2.2, 0.15];

  return [
    boxOnBase("slab", { x: 0, z: 0 }, slab, 0, colors.ground),
    boxOnBase("ground-floor", { x: 0, z: 0 }, groundFloor, slab[1], colors.wall),
    boxOnBase(
      "upstairs",
      { x: 0, z: -1 },
      upstairs,
      slab[1] + groundFloor[1],
      colors.upstairs,
    ),
    // The door sits on the front wall (z is half the depth of the ground floor).
    boxOnBase(
      "front-door",
      { x: 0, z: groundFloor[2] / 2 + door[2] / 2 },
      door,
      slab[1],
      colors.door,
    ),
  ];
}

// Where the camera starts. The scroll path of ticket 27 will replace this.
export const houseCamera = {
  position: [12, 8, 16] as Vec3,
  target: [0, 3, 0] as Vec3,
  fov: 50,
};

// The smoke test model of ticket 13. The Owner copies it here by hand. It is
// never committed (the folder is in .gitignore).
export const SMOKE_GLB_URL = "/house/_dev/house-smoke.glb";

// The smoke model is tried only in development and only when the address has
// `?glb=1`, so a visitor of the live site can never trigger it.
export function wantsSmokeGlb(nodeEnv: string | undefined, search: string): boolean {
  if (nodeEnv === "production") return false;
  return new URLSearchParams(search).get("glb") === "1";
}
