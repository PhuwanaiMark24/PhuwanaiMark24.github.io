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

// Scene 0, eyes opening. These numbers are used by GSAP only, so there is no
// CSS token for them. Lids and the blur-to-sharp run for `eyesOpen` seconds
// (longer than duration.slow: waking up should feel slow). The subtitle starts
// `captionDelay` seconds after pressing and types for `captionType` seconds.
export const eyesOpen = 1.4;
export const captionDelay = 0.5;
export const captionType = 1.0;
export const eyesBlur = "blur(5px)"; // Figma S0B

// The blur is skipped below this width (Tailwind's md breakpoint): blurring a
// full-screen 2560px image is heavy for phones. The eyelids still open.
export const blurMinWidth = "(min-width: 768px)";
