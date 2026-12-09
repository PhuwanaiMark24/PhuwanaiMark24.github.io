# 08: Scene 1: camera to the desk, chapter card, hint

**What to build:** Scene 1 uses `room-desk`. A chapter card "What I've built" (CHAPTER 01, taped, tilt +2° as in Figma S1A, not −2°) falls in with the tape added after; a hand-lettered "come closer" hint (Caveat for now). Scrolling moves the camera toward the desk (scale/translate, ScrollTrigger scrub). No epigraph on this scene. Mobile crop via `object-position`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04, 07

**Status:** ready-for-agent

- [ ] Chapter card text matches the draft; no quote shown.
- [ ] Camera motion is scroll-scrubbed and cleaned up on unmount.
- [ ] Reduced motion: still desk with card and hint.
- [ ] Move the home page `<h1>` (the Owner's name, `sr-only` since ticket 03 in `app/(story)/page.tsx`) so it is visible on screen in this scene's design. Keep exactly one `<h1>` on the page.
- [ ] Contrast on dark image uses the paper card.
- [ ] Alt text without names.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.

**Decisions (9 Dec):** the Owner's name `<h1>` lives on the chapter card (small typewriter line above "CHAPTER 01"); the camera is a scroll scrub on a 300vh track (zoom 1.8, photo `room-desk-3840.webp`; the hint and arrow fade out in the first 30% of the scroll) with a CSS-sticky stage (no pin); the arrow is the Figma SVG saved as `public/story/arrow-to-laptop.svg`; the vignette is a CSS gradient (exception E4); zooming into the laptop, the Polaroids and the 3840 px photo belong to ticket 09.
