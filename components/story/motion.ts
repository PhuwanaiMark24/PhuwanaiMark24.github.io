// Times for GSAP, in seconds. They repeat the duration tokens in
// app/globals.css (GSAP cannot read a Tailwind class), so change both together:
//   fast = --duration-fast (150ms), base = --duration-base (400ms),
//   slow = --duration-slow (900ms).
export const duration = { fast: 0.15, base: 0.4, slow: 0.9 };

// Scene 0: while the image loads, the stitch line creeps to this share
// (90%) over `stitchCreep` seconds, then finishes when the image is ready.
export const stitchCreepTo = 0.9;
export const stitchCreep = 2;

// Scene 0: if the image has not loaded after this long, stop waiting.
export const loaderTimeoutMs = 8000;
