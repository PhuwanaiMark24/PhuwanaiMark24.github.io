// Times for GSAP, in seconds. They repeat the duration tokens in
// app/globals.css (GSAP cannot read a Tailwind class), so change both together:
//   fast = --duration-fast (150ms), base = --duration-base (400ms),
//   slow = --duration-slow (900ms).
export const duration = { fast: 0.15, base: 0.4, slow: 0.9 };

// Scene 0: the "Open the door" text fades in and out slowly until it is
// pressed. `buttonPulse.low` is the faintest opacity, `seconds` one way.
export const buttonPulse = { low: 0.35, seconds: 1.2 };

// Scene 0: if the image has not loaded after this long, stop waiting.
export const loaderTimeoutMs = 8000;

// Scene 0: the wooden door (a photo). After the loader has faded the door
// appears, shakes a little, opens a crack slowly (a creak), stops for a moment,
// then swings wide fast. Cream light sits behind the door at full brightness
// from the moment the door is fully shown (`lightAt`), so it never leaks while
// the door fades in, and the gap looks bright, not grey. Then the light and the
// door fade and the wake-up below starts. GSAP only, so no CSS token.
// Times are seconds from the press; angles are degrees.
export type DoorHinge = "right" | "left";
export const door = {
  hinge: "right" as DoorHinge, // the one switch: which side the hinges are on
  appearAt: duration.fast, // after the loader fade
  appearDuration: 0.3,
  shakeAt: 0.45, // a short rattle, as if someone tries the knob
  shakeDuration: 0.3,
  shakePx: 3,
  shakeRepeats: 5, // back and forth: 6 moves of shakeDuration / 6 each
  ajarAt: 0.75, // slow: opens a crack
  ajarDuration: 0.9,
  ajarDegrees: 12,
  ajarShade: 0.2, // black layer on the door while ajar
  pauseDuration: 0.15,
  swingDuration: 0.9, // fast: swings wide
  whiteHold: 1.2, // the screen stays white (door fully open) before the fade
  swingDegrees: 110,
  swingShade: 0.6,
  fadeDuration: 0.5, // light and door fade out as the wake-up starts
};
// When the light turns on: the door has just finished appearing.
export const lightAt = door.appearAt + door.appearDuration;
export const swingAt = door.ajarAt + door.ajarDuration + door.pauseDuration;
// The wake-up (and the fade of door and light) starts after the swing and the
// white hold.
export const wakeStart = swingAt + door.swingDuration + door.whiteHold;
// The photo (public/story/door-tall.webp), as % of its width. The left
// jamb is 0 to `doorLeft`, the door is `doorLeft` to `hingeAt`, the right jamb is
// `hingeAt` to 100. The hinge turns around `hingeAt`. The photo has its hinge on
// the right; for hinge "left" the whole picture is flipped (scaleX(-1)).
export const doorPhoto = { doorLeft: 7.7, hingeAt: 92.8 };
// The right jamb as % of the width (rounded, so no 7.200000000000003).
export const doorRightJamb = Number((100 - doorPhoto.hingeAt).toFixed(2));
// The free edge swings away from the viewer: rotationY is negative.
export const doorAway = -1;

// Scene 0: waking up. This is the one place to tune the whole 5-second wake-up.
// These numbers are used by GSAP only, so there is no CSS token for them.
//
// `openness` is how far the eyelids have moved: 0 is shut, 1 is fully open.
// The lids move `openness * lidTravelFull` percent of their own height. Full
// open is 125, not 100: each lid ends in an ellipse that sticks out a quarter of
// the lid's height, and that must leave the screen too.
export const lidTravelFull = 125;

// Times are in seconds from the moment the wake-up starts (that is `wakeStart`,
// when the door light is full). Each step runs from `at` for `duration`.
export const eyes = {
  wake: { at: 0, duration: 1.6, openness: 0.4 }, // eyes half open, room very blurry
  droop: { at: 1.6, duration: 1.0, openness: 0.25 }, // sleepy: the lids sink
  blink: { at: 2.6, duration: 0.15, openness: 0 }, // shut tight, fast
  reopen: { at: 2.75, duration: 0.25, openness: 0.4 }, // and open again
  full: { at: 3.0, duration: 2.0, openness: 1 }, // wide awake: blur goes to sharp
};

// Blur while sleepy. A narrow screen (below `blurMinWidth`, Tailwind's md
// breakpoint) shows the picture smaller, so it gets a smaller blur.
export const eyesBlurPx = { wide: 10, narrow: 5 };
export const blurMinWidth = "(min-width: 768px)";

// The blur radius changes in this many jumps, not on every frame, because each
// new radius is expensive to draw. The lids still move smoothly.
export const blurSteps = { wide: 12, narrow: 6 };

// The door subtitle: starts `captionDelay` seconds after pressing and types for
// `captionType` seconds.
export const captionDelay = door.ajarAt; // with the creak
export const captionType = 1.0;

// Scene 1: the camera walks to the desk while the Visitor scrolls (scrub).
// The picture grows from 1 to `scale` around the laptop (`originX`/`originY`
// are % of the picture). Scaling around a point inside the picture never shows
// an edge, as long as `scale` is 1 or more. The photo is 3840 px wide: sharp
// on a 1920 px screen up to scale 2 (3840 / 1920). `scrub` is how many seconds the
// picture takes to catch up with the scroll (a soft follow).
export const deskCamera = {
  scale: 1.8, // the one number to change to zoom more or less
  originX: 52.5,
  originY: 62,
  scrub: 0.6,
  // The hint and the arrow fade out over the first part of the scroll (0.3 =
  // 30%), before the zoom pushes the hint off the screen.
  hintFadeEnd: 0.3,
};

// Scene 1: the entrance plays once, when the scene's top reaches this line.
// The card falls in, then the tape is added, then the hint and the arrow fade
// in. Times in seconds; `fall` is how far above its place the card starts (px).
export const deskEntrance = {
  start: "top 60%",
  fall: 120,
  cardDuration: duration.slow,
  tapeDuration: duration.fast,
  hintDelay: duration.slow + duration.fast + 0.2,
  arrowDelay: duration.slow + duration.fast + 0.6,
};

// Scene 1: where the hint and the arrow sit, as % of the picture (Figma S1A,
// 1280x720). They move with the camera, so they keep pointing at the laptop.
export const deskLayout = {
  hint: { left: 11.4, top: 59.7 },
  arrow: { left: 23.1, top: 62.8, width: 18.6 },
};
