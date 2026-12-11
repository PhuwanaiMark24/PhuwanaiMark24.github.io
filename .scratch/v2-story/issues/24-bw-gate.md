# 24: Scene 1: the gate to the black and white world

**What to build:** After the zoom into the laptop (scene 1), the screen grows to fill the stage, the colour drains out of the picture as the Visitor scrolls, the edge goes dark, and the subtitle "[ the room goes quiet ]" types in. It is part of chapter 01 (no new tab). Scene 5 keeps its colour by time of day.

Spec: Owner's request of 10 Dec 2026. Design: `docs/v2/DESIGN-v2.md` (E4 vignette, E5 grayscale). Follows tickets 08 and 09.

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff. Nothing pushed.

## What was built

- [x] One sticky stage for the whole scene. Two empty boxes inside the tall wrapper only give ScrollTrigger its ranges: the desk part (`data-desk-track`, 500vh, unchanged numbers and tests) and the new part (`data-bw-track`, last 400vh = 300vh of scroll). Heights are tokens `--spacing-desk-world-scroll` (800vh) and `--spacing-bw-scroll` (400vh), mirrored by `deskWorld` in `motion.ts` (a test checks).
- [x] All numbers in `bwWorld` (`motion.ts`): caption 0.04 to 0.5 (types until 0.28), screen grows 0 to 0.35, gray 0.1 to 0.5, paper screen fades 0.45 to 0.6, rooms 0.6 to 0.9, scrub 0.5 s, `fillMargin` 1.15, `coarseSteps` 8.
- [x] Grayscale: a plain number goes 0 to 1 by scrub and each update writes `grayscale(x)` on the two picture layers only (the camera layer and the screen layer). It is `none` while the number is 0, so the big picture carries no filter before the fade. Cleanup clears the filter.
- [x] Below `blurMinWidth` (md) the gray moves in 8 jumps (`bwGrayLevel`). No second image exists, so no crossfade is used.
- [x] Vignette: `vignette-deep` (E4 gradient utility in `globals.css`), opacity scrubbed with the gray. A dark layer (`bg-void/80`) comes in when the paper screen fades.
- [x] Subtitle: same mechanism as the door's (sr-only full sentence, typed copy `aria-hidden`, invisible copy keeps the size). One tween with `bwCaptionEase` fades it in and out. No sound file.
- [x] Reduced motion: no tween. The scene is the still desk and the still screen as before, then the still rooms (ticket 25).
- [x] GSAP rules: `gsap.context` and `ctx.revert()`, `set` and `to` (no `from` in the new part), no CSS transition on what GSAP moves, every element is taken into a variable at the start of the effect (functions given to GSAP never read `ref.current`).
- [x] Tests: `__tests__/scene-one-bw.test.tsx` (mocked GSAP) and `__tests__/scene-one-cleanup.test.tsx` (real GSAP, Strict Mode). The cleanup test calls every start, end and value function after unmount, so it fails if one reads a ref (checked by breaking it on purpose; the first version of the code did hit a real "used before initialised" error that this test found).

## Measured (Chrome headless, Turbopack build in a separate worktree)

- Gray at 0 / 0.5 / 1 of the new part: `none` / `grayscale(1)` / `grayscale(1)`. Vignette opacity 0 / 1 / 1. Scene 2 and all its ancestors have `filter: none` after leaving, also after pressing tab 02 from inside the new part.
- Scene height: 500vh to 800vh (+300vh). Other scenes are not changed (their tracks are their own).
- Frames while scrolling the gray range (180 frames): 390x667 with 4x CPU throttle, mean 22.4 ms, p95 48.7 ms; 1920x1080, mean 17.5 ms, p95 28.2 ms. The one slow frame (about 0.5 s) is the first frame with the filter.

## Known limits

- Real phone performance is not measured (headless only). If it stutters, lower `coarseSteps`.
- `__tests__/story-shell.test.tsx` changed in two places: the list of layers after the screen (now six) and one text lookup scoped to the Polaroid list (the same line is also on a room). The typed counter is named `count`, because an older test looks for `letters`.
