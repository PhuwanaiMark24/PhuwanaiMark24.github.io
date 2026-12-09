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

// Scene 0: the wooden door. After the loader has faded the door appears, the
// knob turns, the door opens a crack slowly (a creak), stops for a moment, then
// swings wide fast. Cream light behind it grows as it opens. Then the light and
// the door fade and the wake-up below starts. GSAP only, so no CSS token.
// Times are seconds from the press; angles are degrees.
export type DoorHinge = "right" | "left";
export const door = {
  hinge: "right" as DoorHinge, // the one switch: which side the hinges are on
  appearAt: duration.fast, // after the loader fade
  appearDuration: 0.3,
  knobAt: 0.45,
  knobDuration: 0.3,
  knobDegrees: 25,
  ajarAt: 0.75, // slow: opens a crack
  ajarDuration: 0.9,
  ajarDegrees: 12,
  ajarLight: 0.3, // light opacity while ajar
  ajarShade: 0.2, // black layer on the door while ajar
  pauseDuration: 0.15,
  swingDuration: 0.9, // fast: swings wide
  swingDegrees: 110,
  swingShade: 0.6,
  fadeDuration: 0.5, // light and door fade out as the wake-up starts
};
export const swingAt = door.ajarAt + door.ajarDuration + door.pauseDuration;
export const wakeStart = swingAt + door.swingDuration;
// rotationY is negative when the hinge is on the right (the free edge goes away
// from the viewer), positive when it is on the left.
export const hingeSign = door.hinge === "right" ? -1 : 1;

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
