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

// Scene 1: the camera. While the Visitor scrolls (scrub) it has two parts:
//  1. walk: the photo grows from 1 to `deskCamera.scale` (2). The photo is
//     3840 px wide, so it is sharp up to 2 on a 1920 px screen.
//  2. zoom: the camera keeps growing to `deskZoom.finalScale` (about 3.15, as in
//     Figma S1B). The photo gets soft, but the laptop screen drawn in the DOM
//     (`deskScreen`) fades in on top of it and stays sharp.
// `walkEnd` and `zoomEnd` are shares of the scroll (0 to 1) over the whole
// track (--spacing-desk-scroll, 500vh). After `zoomEnd` the camera rests.
export const deskZoom = { finalScale: 3.15, walkEnd: 0.5, zoomEnd: 0.75 };

// The camera scale for a scroll progress (0 to 1): straight lines, one per part.
export function deskScaleAt(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  const { finalScale, walkEnd, zoomEnd } = deskZoom;
  if (p <= walkEnd) return 1 + (deskCamera.scale - 1) * (p / walkEnd);
  if (p >= zoomEnd) return finalScale;
  const share = (p - walkEnd) / (zoomEnd - walkEnd);
  return deskCamera.scale + (finalScale - deskCamera.scale) * share;
}

// GSAP animates one tween from 1 to `finalScale`. This ease says how far along
// that tween is (0 to 1) for a scroll progress, so the two parts above fit in it.
export const deskCameraEase = (progress: number) =>
  (deskScaleAt(progress) - 1) / (deskZoom.finalScale - 1);

// Scene 1: the photo (room-desk-3840.webp) and the laptop screen drawn in the
// DOM on top of it. The camera layer and the screen are sized from the PHOTO
// (not from the stage), so they line up on any window shape.
export const deskPhoto = { width: 3840, height: 2143 };

// Where the real laptop display is on the photo, measured on the file (% of the
// photo). `inset` is how much of the display the DOM screen covers: 0.96 leaves
// a thin dark edge round it. TUNE THESE by eye on localhost.
export const deskScreen = {
  onPhoto: { centerX: 51.4, centerY: 58.7, width: 19.0, height: 22.6 },
  inset: 0.96,
  // It fades in between these scroll shares, with the chapter card fading out.
  fadeStart: 0.5,
  fadeEnd: 0.62,
};

// Shape of the DOM screen = shape of the real display (width / height in px).
export const deskScreenAspect =
  (deskScreen.onPhoto.width * deskPhoto.width) /
  (deskScreen.onPhoto.height * deskPhoto.height);

// Width of the DOM screen at full zoom, as a share of the photo's width. Keep
// globals.css --spacing-laptop-w (and --aspect-laptop) in step: a test checks.
export const deskScreenFinalWidth =
  (deskZoom.finalScale * deskScreen.onPhoto.width * deskScreen.inset) / 100;

const round1 = (value: number) => Number(value.toFixed(1));

export const deskCamera = {
  scale: 2, // the sharp limit of the photo; the zoom part goes on to finalScale
  // The camera grows the picture around this point (% of the picture). It is
  // chosen so that at full zoom the laptop screen's middle is exactly in the
  // middle of the stage: origin = (final x centre - 50) / (final - 1).
  originX: round1(
    (deskZoom.finalScale * deskScreen.onPhoto.centerX - 50) / (deskZoom.finalScale - 1),
  ),
  originY: round1(
    (deskZoom.finalScale * deskScreen.onPhoto.centerY - 50) / (deskZoom.finalScale - 1),
  ),
  scrub: 0.6, // seconds the picture takes to catch up with the scroll (soft follow)
  // The hint and the arrow fade out over the first part of the scroll (0.12 =
  // 12%), before the walk pushes the hint off the screen.
  hintFadeEnd: 0.12,
};

// 0 before `fadeStart`, 1 from `fadeEnd`, a straight line between.
export const deskScreenFadeEase = (progress: number) =>
  Math.min(
    1,
    Math.max(0, (progress - deskScreen.fadeStart) / (deskScreen.fadeEnd - deskScreen.fadeStart)),
  );

// Where the DOM screen starts, so it covers the real display at camera scale 1:
// as small as 1 / finalScale of its final size, and moved by the gap between the
// display's middle on the photo and the middle of the stage. xPercent and
// yPercent are % of the screen's own size (how GSAP moves it), so they do not
// depend on the window size. The screen then grows with the same ease as the
// camera, so it stays on the laptop.
export const deskScreenStart = {
  scale: 1 / deskZoom.finalScale,
  xPercent: ((deskScreen.onPhoto.centerX - 50) / 100 / deskScreenFinalWidth) * 100,
  yPercent:
    (((deskScreen.onPhoto.centerY - 50) / 100) * (deskScreenAspect / (deskPhoto.width / deskPhoto.height))) /
    deskScreenFinalWidth *
    100,
};

// Scene 1: the three Polaroids fly in one after another when the scroll
// reaches `at` (a share of the track, after the zoom is done). `fly` is how far
// below their place they start (px); times in seconds.
export const deskPolaroids = { at: 0.75, fly: 60, duration: 0.6, stagger: 0.18 };

// ScrollTrigger's start, as px below the top of the track: the scroll share
// `at` of the distance the track really scrolls (its height minus one screen).
export const polaroidsStartOffset = (trackHeight: number, viewportHeight: number) =>
  Math.round(deskPolaroids.at * Math.max(0, trackHeight - viewportHeight));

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

// Scene 5: the sky changes from sunset to dusk to night while the Visitor
// scrolls through a 400vh track. Every number below is a share of the track
// (0 = the scene reaches the top, 1 = the end). Tune by eye here.
// - dusk / night: when each photo fades in over the one below it.
// - entries: when each timeline card appears (the first with the sunset, the
//   second as the sky turns to dusk, the third as it turns to night).
// - fly: how many px a card rises while it appears.
export const sky = {
  scrub: 0.6,
  fly: 40,
  dusk: { at: 0.3, duration: 0.15 },
  night: { at: 0.65, duration: 0.15 },
  entries: [
    { at: 0.04, duration: 0.08 },
    { at: 0.4, duration: 0.07 },
    { at: 0.74, duration: 0.07 },
  ],
};

// 0 = sunset, 1 = dusk, 2 = night: the badge changes half way through each fade.
export const skyPhaseAt = (progress: number) =>
  progress >= sky.night.at + sky.night.duration / 2
    ? 2
    : progress >= sky.dusk.at + sky.dusk.duration / 2
      ? 1
      : 0;

// How many cards have started to appear (they can be reached with Tab then).
export const entriesShownAt = (progress: number) =>
  sky.entries.filter((entry) => progress >= entry.at).length;

// Scene 6: the lamp. The room starts dark: the night photo (lamp off) under a
// black layer. The Visitor presses the lamp (or waits `autoOnSeconds` with the
// scene on screen) and the lamp photo fades in over it. TUNE BY EYE here.
// Times in seconds from the moment the light turns on; places are % of the PHOTO.
export const lampPhoto = { width: 2560, height: 1429 };
export const lamp = {
  center: { x: 71.5, y: 38.5 }, // the lamp's head on the photo
  // When the window is narrower than the photo, this is the part of the photo
  // that stays in view (0 = left edge, 100 = right edge). 85 keeps the lamp.
  panX: 85,
  offDim: 0.9, // how black the room is before the light (1 = pitch black)
  crossfade: 0.6, // the dark goes, the lamp photo comes
  hintFade: duration.fast, // the ring and the hint go
  ring: { low: 0.35, seconds: 1.2 }, // the ring breathes until the lamp is pressed
  bloom: { at: 0.2, duration: 1.2, from: 0.6, size: 45 }, // size: % of the photo's width
  // The camera pushes in on the lamp (one tween, not tied to the scroll). 1.6 is
  // sharp on a 1280-1440 px screen; the photo is 2560 px wide.
  zoom: { at: 0.5, duration: 1.8, scale: 1.6 },
  // The letter appears where the lamp now is: it fades in, rises `rise` px and
  // grows from `from` to 1. It can be reached (Tab) from `at` seconds on.
  letter: { at: 1.9, duration: 0.7, rise: 24, from: 0.94 },
  tag: { drop: 24, duration: 0.6 }, // the resume tag bounces in after the letter
  autoOnSeconds: 8, // nobody pressed: the light turns on after this long in view
  inViewShare: 0.6, // how much of the scene counts as "in view"
};

// Scene 6: how far to move the camera layer so the lamp comes to the middle of
// the scene after growing by `scale` around the lamp, without showing the edge
// of the photo. All numbers are px in the scene's own box: `box` is where the
// photo's box is, `lamp` where the lamp is. Pure maths, so a test checks it.
export type LampShiftInput = {
  stage: { width: number; height: number };
  box: { left: number; top: number; width: number; height: number };
  lamp: { x: number; y: number };
  scale: number;
};
export function lampCameraShift({ stage, box, lamp: spot, scale }: LampShiftInput) {
  // One axis: want the lamp at `middle`; the photo must still cover 0..size.
  const axis = (size: number, start: number, length: number, at: number) => {
    const first = at + (start - at) * scale; // where the photo's first edge lands
    const last = at + (start + length - at) * scale; // and the last edge
    const lowest = size - last; // moving less than this shows the far edge
    const highest = -first; // moving more than this shows the near edge
    const wanted = size / 2 - at;
    if (lowest > highest) return (lowest + highest) / 2; // the photo is too small to cover
    return Math.min(highest, Math.max(lowest, wanted));
  };
  return {
    x: axis(stage.width, box.left, box.width, spot.x),
    y: axis(stage.height, box.top, box.height, spot.y),
  };
}

// Scene 4: the board. A 350vh track (--spacing-board-scroll). While the Visitor
// scrolls, the camera looks at the kanban board (an added Post-it moves To do,
// Doing, Done), goes to the framed certificate (its text appears and the stamp
// slams down), then pulls back to the whole wall and the story card appears.
// Every `at` and `duration` is a share of the track (0 to 1). Places are % of
// the PHOTO (room-board.webp, 2560x1440). TUNE BY EYE here.
export const boardPhoto = { width: 2560, height: 1440 };
export const board = {
  scrub: 0.6,
  // Camera growth. The photo is 2560 px wide: sharp up to about 1.4 on a 1920 px
  // screen, so 1.4 is the most. It grows less when the certificate would not
  // fit: the framed mat is `matWidth` % of the photo's width and must take at
  // most `fill` of the screen's width (a narrow or tall window shows a much
  // wider photo, so it does not zoom at all there).
  zoom: { max: 1.4, fill: 0.9 },
  matWidth: 29,
  // When the photo's box is more than this many times wider than the screen (a
  // phone or a tall window) pulling back shows only the middle of an empty wall,
  // so the camera stays on the certificate at the end.
  wideBoxRatio: 1.2,
  // The chapter card sits at the bottom left from this width (Tailwind's lg);
  // below it the card is at the top and would cover the certificate, so it fades
  // out when the camera goes to the certificate and stays out.
  chapterCardMinWidth: 1024,
  // The three places the camera looks at (% of the photo).
  targets: {
    kanban: { x: 22.6, y: 31.4 },
    certificate: { x: 70.9, y: 34.7 },
    wall: { x: 50, y: 50 },
  },
  // With reduced motion nothing moves, so a narrow screen is set once on the
  // certificate (the part that has words), as % of the photo's width.
  stillFocusX: 70.9,
  // The Post-it that moves: its width (% of the photo's width) and its three
  // places (centre, % of the photo): bottom of the To do column, a free slot in
  // Doing, a free slot in Done. It never covers a Post-it that is in the photo.
  sheet: {
    size: 4.1,
    stops: [
      { x: 10.8, y: 48.3 },
      { x: 20.9, y: 37.2 },
      { x: 31.6, y: 37.2 },
    ],
    appear: { at: 0.04, duration: 0.05, drop: 40 },
    moves: [
      { at: 0.12, duration: 0.1 },
      { at: 0.24, duration: 0.1 },
    ],
  },
  toCertificate: { at: 0.36, duration: 0.16 },
  certificate: { at: 0.52, duration: 0.06, rise: 16 },
  stamp: { at: 0.6, duration: 0.05, from: 1.8, opacity: 0.9 },
  toWall: { at: 0.72, duration: 0.14 },
  card: { at: 0.88, duration: 0.07, rise: 24 },
};

export type BoardStage = { width: number; height: number };

// Where the photo's box is inside the stage, in px: at least as big as the
// stage (like object-cover), in the photo's shape, and `focus` (% of the box's
// width) is kept as near the middle as the edges allow. The CSS in SceneFour
// says the same thing, so the two must stay in step.
export function boardBox(stage: BoardStage, focus: number) {
  const width = Math.max(stage.width, (stage.height * boardPhoto.width) / boardPhoto.height);
  const height = (width * boardPhoto.height) / boardPhoto.width;
  const left = Math.min(0, Math.max(stage.width - width, stage.width / 2 - (focus / 100) * width));
  const top = (stage.height - height) / 2;
  return { left, top, width, height };
}

export function boardZoom(stage: BoardStage) {
  const box = boardBox(stage, 50);
  const fits = (board.zoom.fill * stage.width) / ((board.matWidth / 100) * box.width);
  return Math.min(board.zoom.max, Math.max(1, fits));
}

// The camera layer's transform (its origin is its top left corner) that puts a
// place of the photo (% of the photo) in the middle of the stage at `scale`,
// moved no further than the photo still covers the whole stage.
export function boardCameraFor(target: { x: number; y: number }, stage: BoardStage, scale: number) {
  const box = boardBox(stage, 50);
  const axis = (size: number, start: number, length: number, point: number) => {
    const highest = -scale * start; // moving more shows the near edge
    const lowest = size - scale * (start + length); // moving less shows the far edge
    if (lowest > highest) return (lowest + highest) / 2;
    return Math.min(highest, Math.max(lowest, size / 2 - scale * point));
  };
  return {
    scale,
    x: axis(stage.width, box.left, box.width, box.left + (target.x / 100) * box.width),
    y: axis(stage.height, box.top, box.height, box.top + (target.y / 100) * box.height),
  };
}

// The three camera positions of the scene for this stage.
export function boardStops(stage: BoardStage) {
  const zoom = boardZoom(stage);
  const stays = boardBox(stage, 50).width > board.wideBoxRatio * stage.width;
  return {
    kanban: boardCameraFor(board.targets.kanban, stage, zoom),
    certificate: boardCameraFor(board.targets.certificate, stage, zoom),
    wall: stays
      ? boardCameraFor(board.targets.certificate, stage, 1)
      : boardCameraFor(board.targets.wall, stage, 1),
    // Is the chapter card shown at the end? Only where it cannot cover the
    // certificate: a wide screen, where it sits at the bottom left.
    cardAtEnd: !stays && stage.width >= board.chapterCardMinWidth,
  };
}
