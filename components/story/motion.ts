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
// The two jambs and the door leaf are cut from the same photo and meet on two
// straight lines (doorLeft and hingeAt). Where two clipped layers meet exactly,
// the soft (anti-aliased) edge of each is half transparent, and a thin line of
// what is behind them shows (a seam on a phone: at 390 px wide, x = 30 and x = 362,
// which are 7.7% and 92.8% of the width). So each jamb reaches `seamOverlap` %
// of the width under the leaf. The leaf is drawn over the jambs, so nothing
// changes while the door is shut.
export const doorSeamOverlap = 0.4;
export const doorJambs = {
  left: Number((doorPhoto.doorLeft + doorSeamOverlap).toFixed(2)),
  right: Number((doorPhoto.hingeAt - doorSeamOverlap).toFixed(2)),
};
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

// The whole wake-up in seconds from the press: the page cannot scroll until it
// ends. If its timeline never ends (it did not run), the page is unlocked after
// `scrollLockFailSafeSeconds` more, so a Visitor is never stuck.
export const wakeTotalSeconds = wakeStart + eyes.full.at + eyes.full.duration;
export const scrollLockFailSafeSeconds = 2;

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
  // The arrow starts where "come closer" ends (left, top) and stops short of
  // the laptop: its tip is at 36.3% / 69.6% of the picture, and the laptop's
  // lower left corner is at about 41.0% / 77.0%, so about 61px of a 1280px
  // picture (4.8% of its width) stays free. `file` is the SVG's own size in px.
  arrow: { left: 23.1, top: 62.8, width: 13.91, file: { width: 178, height: 62 } },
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
  // The dark goes and the lamp photo comes as a circle that grows out of the
  // lamp (`center`): a clip-path circle of radius 0 to `radius` (% of the
  // clipped box's diagonal measure; 150 covers the photo from any lamp place).
  reveal: { seconds: 1.4, radius: 150, ease: "power2.inOut" },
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

// The note button over the yellow Post-it is usable once the Post-it has landed
// in Done (the end of its last move), as a share of the track.
const lastMove = board.sheet.moves[board.sheet.moves.length - 1];
export const noteLandedAt = lastMove.at + lastMove.duration;
// The thin glowing ring round it blinks gently: `low` is the faintest opacity,
// `seconds` one way. With reduced motion the ring is still.
export const noteRing = { low: 0.35, seconds: 1.1 };
// The signature in the note's dialog fades in (`seconds`) `delay` seconds after
// the dialog opens, when the words have been there for a moment.
export const noteSignature = { delay: 0.6, seconds: 0.8 };
// The box of the Post-it, and of the button over it, at a place (% of the
// photo). One function for both, so they cannot drift apart. The centring is by
// margins of half the size: a percent margin is a share of the container's
// width, like the width, and the box is square, so it is exact. (A CSS
// translate would not do: GSAP turns it into pixels of the size the box had at
// that moment, and the Post-it then sat half its size off after a resize.)
export function noteBox(place: { x: number; y: number }) {
  const half = `${-board.sheet.size / 2}%`;
  return {
    left: `${place.x}%`,
    top: `${place.y}%`,
    width: `${board.sheet.size}%`,
    marginLeft: half,
    marginTop: half,
  };
}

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

// Scene 2: the notebook. A 300vh track (--spacing-believe-scroll). While the
// Visitor scrolls, four handwritten sentences are wiped open from left to right
// on the left page, one after another, with no stretch of scroll where nothing is
// being written until the last sentence is done. Then the scene holds for
// `notebookHold`, so the Visitor can read it. Sentences 1 to 3 have two
// lines in the picture: the first line is wiped, then the second.
export const notebookPhoto = { width: 2560, height: 1428 };
export const notebook = {
  scrub: 0.6,
  // % of the photo's width the view is centred on (the middle of the left page,
  // where all the writing is, a little to the right so that on a phone the end
  // of the writing stays clear of the chapter tabs). It only matters on a
  // screen narrower than the photo's shape.
  focusX: 35,
};

// How far each sentence is moved to the right of the place measured for it, as
// % of the photo's width (so it follows the photo on every screen). The left
// edge of the left page leans to the right going down the page, so the lower the
// sentence, the further right it starts: 0, 20, 80 and 100 px on a 1440 px wide
// screen.
export const notebookShift = [0, 1.4, 5.6, 7];
// On a narrow screen (`notebookNarrowMax` px wide or less) the photo is much
// wider than the screen and the writing nearly fills it, so sentence 3 is moved
// less (3.9% = about 56 px on a 1440 px screen): its last letter then ends one
// space before the chapter tabs instead of going under one.
export const notebookNarrowMax = 480;
export const notebookShiftNarrow = [0, 1.4, 3.9, 7];
export function notebookShiftFor(width: number) {
  return width <= notebookNarrowMax ? notebookShiftNarrow : notebookShift;
}

// The angle (degrees, turned counter-clockwise, so the right end goes up) each
// sentence is written at, to lie on the plane of the paper. Measured by the Owner
// as the angle seen on screen along red lines drawn on the photo's render
// (blocks 1 to 4). GSAP sets it once (`rotation`) and never animates it.
export const handwritingTilt = [15, 16, 20, 21];

// Where each sentence starts on the LEFT page: `left` and `top` are the top left
// corner of the picture before it is turned, as % of the photo's width and
// height, `width` is % of the photo's width. Measured on room-notebook.webp
// (2560x1428): the page's corners were read off the image, then, with the
// angles above and the shifts above, the biggest writing that keeps at least 30
// photo px between two sentences and from every page edge was searched, at the
// same scale for all four (0.28 of their file size, so the letters are not made
// smaller). Each picture is turned around the middle of its left edge. All four were then moved 0.4% to the right: in the render the lowest sentence touched the page edge. The
// right page (with the pen) stays empty.
export const notebookSpots = [
  { left: 23.1, top: 50.3, width: 20.7 },
  { left: 23.1, top: 58.4, width: 21.5 },
  { left: 23.1, top: 68.4, width: 19.0 },
  { left: 23.1, top: 75.3, width: 16.8 },
];

// The camera slowly pushes in while the writing is wiped open: the scale goes
// from 1 to `notebookZoomEnd` around `notebookOrigin` (the middle of the left
// page, as % of the photo, from its corners in room-notebook.webp). The photo's
// box is bigger than the screen and the origin is inside it, so growing it can
// never show an edge of the picture.
export const notebookZoomEnd = 1.12;
// The hold after the last sentence is written, as a share of the scene's scroll
// (0.12 = about 36vh of the 300vh track). The track is not made taller: the
// writing is wiped a little faster to make room, so the Visitor has time to read.
export const notebookHold = 0.12;
export const notebookOrigin = { x: 36, y: 61 };
// The chapter card starts this much lower (share of the screen's height) and
// rises to its place over the scene: it rises more slowly than the picture,
// which grows out of the photo's middle.
export const notebookCardRise = 0.12;
// Room kept free of writing at each side of the screen, in px: 0 on the left,
// and on the right the chapter tabs (--spacing-tab-w minus --spacing-tab-hidden).
export const notebookSafe = { left: 0, right: 32 };

export type NotebookStage = { width: number; height: number };

// Where the notebook photo's box is in the stage, in px (the same maths as
// `boardBox`, for this photo): at least as big as the stage, in the photo's
// shape, `focus` (% of its width) as near the middle as the edges allow.
export function notebookBox(stage: NotebookStage, focus: number) {
  const width = Math.max(stage.width, (stage.height * notebookPhoto.width) / notebookPhoto.height);
  const left = Math.min(0, Math.max(stage.width - width, stage.width / 2 - (focus / 100) * width));
  return { left, width };
}

// The clip-path of a two-line picture: the first line (rows above `split`, % of
// the height) is shown from the left up to `first` (% of the width) and the
// second line (rows below it) up to `second`. 0 and 0 shows nothing; 100 and
// 100 shows the whole picture.
export function notebookClip(first: number, second: number, split: number) {
  return `polygon(0% 0%, ${first}% 0%, ${first}% ${split}%, ${second}% ${split}%, ${second}% 100%, 0% 100%)`;
}
// The clip-path of a one-line picture, shown up to `x` (% of the width).
export function notebookWipe(x: number) {
  return `inset(0% ${100 - x}% 0% 0%)`;
}

// One piece of writing: a line of a sentence. `from` and `to` are clip-paths.
export type NotebookStep = {
  sentence: number;
  from: string;
  to: string;
  at: number;
  duration: number;
};

// All the steps of the scene, one after another with no gap: the length of a
// step is the length of the ink it writes (% of the picture's width times the
// picture's px width), so the pen goes at the same speed everywhere, and the
// steps together fill the track from 0 to `1 - notebookHold`. The last part
// (`notebookHold`) is a hold: the writing is done and only the camera drifts.
export function notebookSteps(
  sentences: { width: number; split: number | null; lineEnds: number[] }[],
): NotebookStep[] {
  const pieces: { sentence: number; from: string; to: string; length: number }[] = [];
  sentences.forEach((sentence, index) => {
    const lengths = sentence.lineEnds.map((end) => (end / 100) * sentence.width);
    if (sentence.split === null) {
      pieces.push({
        sentence: index,
        from: notebookWipe(0),
        to: notebookWipe(100),
        length: lengths[0],
      });
      return;
    }
    const [firstEnd] = sentence.lineEnds;
    // The first line. The second line is still hidden.
    pieces.push({
      sentence: index,
      from: notebookClip(0, 0, sentence.split),
      to: notebookClip(firstEnd, 0, sentence.split),
      length: lengths[0],
    });
    // The second line. The first is done: its clip runs on to 100, where there
    // is no ink, so nothing changes in view.
    pieces.push({
      sentence: index,
      from: notebookClip(firstEnd, 0, sentence.split),
      to: notebookClip(100, 100, sentence.split),
      length: lengths[1],
    });
  });
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0);
  let at = 0;
  return pieces.map((piece) => {
    const duration = (piece.length / total) * (1 - notebookHold);
    const step = { sentence: piece.sentence, from: piece.from, to: piece.to, at, duration };
    at += duration;
    return step;
  });
}
// The clip-path a sentence has before anything is written.
export function notebookHidden(sentence: { split: number | null }) {
  return sentence.split === null ? notebookWipe(0) : notebookClip(0, 0, sentence.split);
}

// The most the camera may push in for this screen: `notebookZoomEnd`, or less
// where growing the picture around its origin would push the writing off the
// left edge of the screen or under the chapter tabs (a phone: the photo is much
// wider than the screen and the writing nearly fills it). Never below 1.
export function notebookZoom(
  stage: NotebookStage,
  sentences: { width: number; height: number }[],
) {
  const box = notebookBox(stage, notebook.focusX);
  const at = (percent: number) => box.left + (percent / 100) * box.width;
  const origin = at(notebookOrigin.x);
  const shifts = notebookShiftFor(stage.width);
  let most = notebookZoomEnd;
  sentences.forEach((sentence, index) => {
    const spot = notebookSpots[index];
    const turn = (handwritingTilt[index] * Math.PI) / 180;
    const high = (spot.width * sentence.height) / sentence.width; // % of photo width
    const left = spot.left + shifts[index];
    const first = at(left - (high / 2) * Math.sin(turn));
    const last = at(left + spot.width * Math.cos(turn) + (high / 2) * Math.sin(turn));
    // Growth `scale` moves a point to origin + scale * (point - origin).
    if (first < origin) most = Math.min(most, (origin - notebookSafe.left) / (origin - first));
    if (last > origin) most = Math.min(most, (stage.width - notebookSafe.right - origin) / (last - origin));
  });
  return Math.max(1, most);
}

// Scene 3: the shelf. A 500vh track (--spacing-shelf-scroll). While the Visitor
// scrolls: the photo whips in from the left (blurred in steps on a wide screen,
// like the wake-up), the chapter card goes, the camera zooms on the books (the
// READING card appears) and then on the game controller (a plain ring and the
// PLAYING card appear). Then the camera backs out to the whole shelf and the
// three picture frames on the top row become buttons (a hint says "Tap a
// frame"). Every `at` and `duration` is a share of the track (0 to 1). Places
// are % of the PHOTO (room-shelf.webp, 2560x1429). TUNE BY EYE here.
// The track grew from 400vh to 500vh for the last part. The scroll distance is
// the track minus one screen (300vh -> 400vh), so every number up to `playing`
// is the old one times 0.75: the same scroll distances as before.
export const shelfPhoto = { width: 2560, height: 1429 };
export const shelf = {
  scrub: 0.6,
  // The wide view is centred here (% of the photo's width): the right column of
  // the shelf, where the books and the controller are, on a screen narrower than
  // the photo's shape.
  focusX: 62,
  // The whip-pan: the photo slides in from the left over this share of the
  // track. The blur (the wake-up's `eyesBlurPx.wide` in `blurSteps.wide` jumps)
  // goes with it; a screen below `blurMinWidth` gets no blur.
  whip: { at: 0, duration: 0.09 },
  // The two places the camera looks at (% of the photo) and the most it grows.
  // The photo is 2560 px wide: sharp up to about 1.5 on a 1920 px screen.
  zoomMax: 1.5,
  targets: {
    books: { x: 65.2, y: 19.6 }, // the books on the top shelf, right column
    controller: { x: 63.9, y: 86.4 }, // the white controller
  },
  chapterCard: { out: 0.15, duration: 0.0375 }, // goes as the camera starts to move
  toBooks: { at: 0.165, duration: 0.105 },
  reading: { at: 0.285, duration: 0.0375, out: 0.405 }, // appears, stays until `out`
  toController: { at: 0.435, duration: 0.105 },
  ring: { at: 0.54, duration: 0.0375, size: 13, low: 0.35, seconds: 1.2 }, // size: % of the photo's width
  playing: { at: 0.57, duration: 0.0375 },
  // The camera backs out to the whole shelf, and the ring and the PLAYING card
  // go (the PLAYING card would sit on the first frame).
  toOverview: { at: 0.75, duration: 0.105 },
  controllerOut: { at: 0.75, duration: 0.0375 },
  // The three frame buttons and the hint appear, then (on a screen narrower
  // than the photo) the camera pans along the row of frames until the end.
  frames: { at: 0.86, duration: 0.04, pan: { at: 0.86, duration: 0.14 } },
  // The ring around each frame breathes (opacity, seconds one way), like the
  // controller's ring.
  frameRing: { low: 0.35, seconds: 1.2 },
  rise: 24, // px a card rises while it fades in
};

// The photo gallery dialog (scene 3). `swipePx`: how far a finger must move
// sideways to change photo. A photo slides out by `slideXPercent` of its own
// width while it fades, and the next one slides in from the other side.
export const gallery = {
  swipePx: 48,
  slideXPercent: 12,
  slideDuration: duration.base,
  // On opening: the title and the photo fade in and rise a little, one after
  // the other.
  open: { rise: 16, duration: duration.base, stagger: 0.12 },
};

// The game story dialog (scene 3, tickets 21 and 27), opened by the ring on
// the controller. Times are seconds. The dialog's black fades in, then the two
// curtain halves slide apart (to the sides), then the Visitor goes through the
// pictures by pressing anywhere (or the dots, a swipe, the arrow keys). Each
// picture's caption comes `caption.delaySeconds` after the picture starts to
// fade in; `autoAdvanceSec` after the caption is whole, the next picture comes
// by itself. After the last one the picture fades to black, the quote comes line
// by line and rests, and the dialog fades out and closes.
export const story = {
  fadeInSeconds: 0.4, // the black
  curtain: { seconds: 1.6, ease: "power2.inOut", stripes: 6 }, // stripes per half
  crossSeconds: 1.2, // the next picture fades in over the one before
  zoomSeconds: 12, // a picture grows slowly from 1 to `zoom` while it is shown
  zoom: 1.05,
  swipePx: 48,
  // The caption: the old one goes quickly, the new one comes `delaySeconds`
  // after the picture starts to change, rising `rise` px (its plate fades in
  // over `plateSeconds`). Then it types in letter by letter: `typeCharSec` for
  // each letter, but never longer than `typeMaxSec` in all (a long sentence
  // types faster). Each letter fades in over `charFadeSec`.
  caption: {
    delaySeconds: 0.4,
    plateSeconds: 0.4,
    outSeconds: 0.3,
    rise: 8,
    typeCharSec: 0.02,
    typeMaxSec: 2.0,
    charFadeSec: 0.05,
  },
  autoAdvanceSec: 10, // counted from the end of the typing
  clickDebounceMs: 250, // a press right after a press does nothing
  preload: { first: 2, ahead: 2 },
  end: {
    pictureFadeSeconds: 1.5,
    lineSeconds: 0.9,
    lineRise: 12, // px a line rises while it fades in
    pauseSeconds: 0.8, // between line 1 and line 2
    restSeconds: 5, // both lines stay
    outSeconds: 1.2, // the dialog fades out
  },
  closeSeconds: 0.3, // a short fade when the Visitor closes it early
};

// Leaving the story for the details page (the "skip the tour" link, or pushing
// on past the end of scene 6): the screen fades to black (`fadeSeconds`), then
// particles burst from the middle of the screen, slow down and fade. After
// `totalSeconds` the page goes to /details; if the animation never reports it,
// `failSafeSeconds` does it. A press, a click, a tap, Esc or Enter skips the wait
// (not in the first `skipGraceMs`, so the click that started it cannot skip it).
// Pushing on past the end: `endPushPx` of wheel, swipe or arrow keys (all
// counted together, forgotten after `endPushIdleMs` without a push).
export const leave = {
  fadeSeconds: 0.4,
  totalSeconds: 5,
  failSafeSeconds: 5.5,
  skipGraceMs: 250,
  endPushPx: 240,
  endPushIdleMs: 800,
  reducedFadeSeconds: 0,
};
// The particles. Their number follows the screen's area, with a ceiling (lower
// on a phone). `speed` is a share of the screen's short side per second, `drag`
// slows them (1/s), `life` is how long one lives, `spawnSpread` is how long the
// births are spread (so the burst keeps going), `size` is in px, `dprMax` limits
// the canvas's pixel ratio, `maxStep` keeps one slow frame from jumping.
export const particles = {
  desktopMax: 220,
  mobileMax: 90,
  mobileBelowPx: 768,
  areaPerParticle: 9000,
  speed: { min: 0.15, max: 0.85 },
  drag: 1.4,
  life: { min: 2.2, max: 3.4 },
  spawnSpread: 1.5,
  size: { min: 2, max: 6 },
  dprMax: 2,
  maxStep: 0.05,
  // The token names that colour them (read with getComputedStyle).
  colors: [
    "--color-paper",
    "--color-sticky-yellow",
    "--color-sticky-blue",
    "--color-sticky-pink",
    "--color-sticky-green",
  ],
};

// The time between two letters of a caption of `count` letters: `typeCharSec`,
// or less when that would take longer than `typeMaxSec` in all (the last
// letter's own fade is included in the limit).
export function typeStepSeconds(count: number) {
  const { typeCharSec, typeMaxSec, charFadeSec } = story.caption;
  if (count <= 1) return 0;
  return Math.min(typeCharSec, (typeMaxSec - charFadeSec) / (count - 1));
}

// How many pictures to have loaded. Before the Visitor shows interest (focus,
// hover, touch or press on the ring) none. Once warm, the first few. While the
// dialog plays, the one on screen and a few ahead. A pure function for testing.
export function storyFramesToLoad(state: { warm: boolean; open: boolean; index: number; count: number }) {
  if (!state.open) return state.warm ? Math.min(state.count, story.preload.first) : 0;
  return Math.min(state.count, Math.max(story.preload.first, state.index + 1 + story.preload.ahead));
}

// The book dialog (scene 3): the cover slides in from the right while it fades
// and turns a little, then rests (the resting tilt is a CSS class). The words
// follow one after another.
export const bookDialog = {
  coverX: 48, // px it starts to the right
  coverTurn: 6, // degrees it starts turned beyond its resting tilt
  coverDuration: duration.slow,
  lines: { rise: 12, duration: duration.base, stagger: 0.12, delay: 0.3 },
};

export type ShelfStage = { width: number; height: number };

// Where the photo's box is in the stage, in px: at least as big as the stage,
// in the photo's shape, `focus` (% of its width) as near the middle as the edges
// allow. SceneThree's CSS says the same thing.
export function shelfBox(stage: ShelfStage, focus: number) {
  const width = Math.max(stage.width, (stage.height * shelfPhoto.width) / shelfPhoto.height);
  const height = (width * shelfPhoto.height) / shelfPhoto.width;
  const left = Math.min(0, Math.max(stage.width - width, stage.width / 2 - (focus / 100) * width));
  return { left, top: (stage.height - height) / 2, width, height };
}

// The camera layer's transform (its origin is its top left corner) for a stop:
// grow by `scale` and bring the place `target` (% of the photo) to the middle,
// without ever showing an edge of the photo. It is `lampCameraShift` (scene 6:
// growth around the place itself) turned into a move for an origin at the corner:
// moving by `shift` after growing around P is the same as moving by
// `shift + P * (1 - scale)` after growing around the corner.
export function shelfCameraFor(target: { x: number; y: number }, stage: ShelfStage, scale: number) {
  const box = shelfBox(stage, shelf.focusX);
  const spot = {
    x: box.left + (target.x / 100) * box.width,
    y: box.top + (target.y / 100) * box.height,
  };
  const shift = lampCameraShift({ stage, box, lamp: spot, scale });
  return { scale, x: shift.x + spot.x * (1 - scale), y: shift.y + spot.y * (1 - scale) };
}

// The camera along the row of frames, at scale 1: it starts centred on the first
// frame and ends centred on the last one (`spots` are the frames' places, % of
// the photo). On a screen as wide as the photo's shape the photo has no room to
// move, so both ends are the same and nothing pans; on a phone it pans along
// the row. Never shows an edge of the photo.
export function shelfFramesPan(stage: ShelfStage, spots: { left: number; width: number }[]) {
  const box = shelfBox(stage, shelf.focusX);
  const centreOf = (spot: { left: number; width: number }) =>
    box.left + ((spot.left + spot.width / 2) / 100) * box.width;
  const fit = (centre: number) => {
    const least = stage.width - box.width - box.left;
    const most = -box.left;
    return { scale: 1, x: Math.min(most, Math.max(least, stage.width / 2 - centre)), y: 0 };
  };
  return { from: fit(centreOf(spots[0])), to: fit(centreOf(spots[spots.length - 1])) };
}

// The camera's three places: the whole shelf, the books, the controller.
export function shelfStops(stage: ShelfStage) {
  return {
    wide: { scale: 1, x: 0, y: 0 },
    books: shelfCameraFor(shelf.targets.books, stage, shelf.zoomMax),
    controller: shelfCameraFor(shelf.targets.controller, stage, shelf.zoomMax),
  };
}

// Scene 1, part two (tickets 24 and 25): the black and white world. After the
// zoom into the laptop the scene goes on for 300vh more. The desk part (the
// camera, the screen, the Polaroids) keeps its own scroll range, the first
// `deskVh` screens; the new part is the last `worldVh` screens. They repeat
// --spacing-desk-world-scroll (800vh) and --spacing-bw-scroll (400vh) in
// app/globals.css, so change both together (a test checks).
export const deskWorld = { deskVh: 5, worldVh: 3 };

// The new part is a scrub with these steps. Each number is a share of that
// part (0 = the zoom is done, 1 = the scene lets go). Tune by eye here.
// - caption: the subtitle appears, types until `typed`, and goes at `out`.
// - fill: the laptop screen grows until it fills the stage.
// - gray: the picture fades from colour to gray (and the edge goes dark).
// - screenOut / dim: the paper screen fades away, a dark layer comes in.
// - rooms: the three rooms appear one after another (`stagger` is the gap
//   between two starts, in the same unit as `duration`, one room's own time;
//   `fly` is how far below its place a room starts, px).
export const bwWorld = {
  caption: { at: 0.04, typed: 0.28, out: 0.5 },
  fill: { from: 0, to: 0.35 },
  gray: { from: 0.1, to: 0.5 },
  screenOut: { from: 0.45, to: 0.6 },
  rooms: { from: 0.6, to: 0.9, duration: 1, stagger: 0.35, fly: 24 },
  scrub: 0.5, // seconds the picture takes to catch up (soft follow)
  // How much bigger than a perfect fit the screen grows, so no edge of the
  // stage shows (on a narrow screen the screen is not exactly centred).
  fillMargin: 1.15,
  // Below `blurMinWidth` the gray changes in this many jumps, not smoothly:
  // fewer repaints of the big picture on a phone.
  coarseSteps: 8,
};

// A px offset below the top of a trigger for a share of its scroll distance
// (its height minus one screen), like polaroidsStartOffset.
export const bwOffset = (share: number, trackHeight: number, viewportHeight: number) =>
  Math.round(share * Math.max(0, trackHeight - viewportHeight));

// The gray level (0 to 1) the picture really gets: as it is, or rounded to
// `steps` jumps (0 or none: smooth).
export const bwGrayLevel = (level: number, steps = 0) =>
  steps > 0 ? Math.round(Math.min(1, Math.max(0, level)) * steps) / steps : level;

// The subtitle's opacity over its own scroll range (0 to 1): it fades in over
// the first tenth, stays, and fades out over the last tenth. It is the ease of
// ONE tween that goes to 1, so there are never two tweens on one opacity.
export const bwCaptionEase = (progress: number) =>
  Math.min(1, progress / 0.1, (1 - progress) / 0.1);

// How much the screen must grow to cover the stage (with the margin). A box of
// size 0 (nothing measured yet) does not grow.
export function bwFillScale(stage: { width: number; height: number }, box: { width: number; height: number }) {
  if (box.width <= 0 || box.height <= 0) return 1;
  return Math.max(1, Math.max(stage.width / box.width, stage.height / box.height) * bwWorld.fillMargin);
}

// "back to the desk": the scroll position (px from the top of the page) where
// the camera has finished zooming into the laptop and the Polaroids come in:
// `deskPolaroids.at` of the desk part's scroll distance.
export function deskZoomScrollTop({
  trackTop,
  trackHeight,
  viewport,
}: {
  trackTop: number;
  trackHeight: number;
  viewport: number;
}) {
  return trackTop + polaroidsStartOffset(trackHeight, viewport);
}

// A room tilts toward the mouse: `x` and `y` are the pointer's place in the
// card (0 to 1, from the top left). The card turns at most `max` degrees.
export const roomTilt = { max: 4, perspective: 800 };
export function roomTiltFor(x: number, y: number) {
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  return {
    rotationY: (clamp(x) - 0.5) * 2 * roomTilt.max,
    rotationX: -(clamp(y) - 0.5) * 2 * roomTilt.max,
  };
}

// The project room dialog opens softly: the paper rises `fly` px and fades in
// over `duration` seconds (not with reduced motion).
export const roomDialog = { fly: 16, duration: duration.base };

// The idle nudge (a small round hint at the bottom centre). It shows after the
// Visitor has done nothing for `idleSeconds`. It fades in and out in `fadeIn` and
// `fadeOut` seconds; the arrow in it bobs `bobPx` px down and up, one way in
// `bobSeconds` (only without reduced motion).
export const scrollNudge = {
  idleSeconds: 120,
  fadeIn: duration.base,
  fadeOut: duration.base,
  bobPx: 4,
  bobSeconds: 0.8,
};
