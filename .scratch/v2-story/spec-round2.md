# v2 round 2 — scenes 2, 3, 4 (spec addendum)

Round 1 spec: `spec.md`. Design: `docs/v2/DESIGN-v2.md`. Content: `docs/v2/v2-content-draft.md`. Owner answers of 10 Dec 2026 are the source for the decisions below.

## Shape (same as scenes 1 and 5)
- A tall track with a token height (`--spacing-*-scroll`), holding one `sticky top-0 h-screen overflow-hidden` stage and one scrubbed GSAP timeline. All numbers in `components/story/motion.ts`.
- Nothing above a sticky stage may have `overflow` (ticket 12 lesson). The scenes are added to the "tall scene" list in `StoryShell` so they do not get `flex min-h-screen`.
- Reduced motion: no tween is created; the final state is shown still, one screen high.
- `ChapterCard` (new, used by scenes 2-4 only for now): label, name, epigraph, tape.
- Each scene replaces its `StillCard` and adds its content to `/skip` through `content/story.ts`.

## Scene 2 — "I believe" (`room-notebook`)
- Four hand-written lines on the notebook pages, in this order: (1) Anyone can build a website now. Thinking it through is different. (2) The knowledge is free for everyone. Doing the work is what sets you apart. (3) A website is your face. "Wow" is not enough. People should see how it works. (4) Keep moving forward, and charge in. Line 1 is also the chapter epigraph; if the repeat looks too much on screen, report it to the Owner.
- The lines are the Owner's own handwriting as images (`public/story/handwriting/hand-1..4.webp`, transparent, ink colour; 1342x102, 1585x104, 1664x108, 884x117). They are not SVG, so no stroke-dashoffset. `HandwritingLine` (src, width, height, text) reveals the image left to right with `clip-path` driven by GSAP scrub. The real text is a `<p class="sr-only">`, the image is `aria-hidden`.
- No transition on `clip-path` or `opacity` of anything GSAP controls.
- The caption "[ pen scratching softly ]" is NOT shown until there is a real sound file.

## Scene 3 — "What I'm into" (`room-shelf`, 228 KB, already compressed)
- Whip-pan = the photo slides in from the left at the start of this scene's own track (not joined to scene 2's track), stepped blur (`blurSteps`, off below `blurMinWidth`), then two zoom stops (books, then the game controller), scale at most 1.5, using `lampCameraShift` so the photo edge never shows.
- Cards: PLAYING "I like action RPGs where I catch monsters, fight, farm for hours, and build something new." and READING "The Mountain Is You" (title only, no author until the Owner checks). Hand label "books": as in Figma; if it is a `[[TODO]]`, report it, never invent.
- No game character, logo or brand drawing anywhere. The controller ring is a plain ring.
- Alt text describes "a white game controller", no brand.

## Scene 3b — see ticket 21 (not built in round 2).

## Scene 4 — "How I work" (`room-board`)
- Zoom from the kanban board (left) to the framed certificate (right). Only the added Post-it sheets move To do -> Doing -> Done (plain colour, `aria-hidden`), never over what is in the photo.
- Certificate (DOM text on the blank mat): AI HACKATHON ROUTE OPTIMIZATION 2026, Bangkok University, 17 Oct 2026, stamp HONORABLE MENTION. Not used from Figma: "first competition", the blurred signatures.
- Story card "How I work": "I gather the data, study the algorithm, and choose the approach. Then I brief AI to write the code, and I read it to make sure it works."
- Zoom at most 1.5 (the photo is 2560 px wide).

## Tokens
Only numbers that exist in the theme for spacing (0, 1, 2, 4, 6, 8, 12, 16, 24); bigger sizes get named tokens like `--spacing-entry-w`. New: the three `--spacing-*-scroll`, stamp and certificate sizes, `--tilt-left-xl`, text sizes read from Figma with `get_design_context` (read only).

## Tests
Vitest per scene (pure functions in `motion.ts`, reduced motion, content, no `[[TODO`) plus one browser run per scene (outside the repo): sticky stage at top 0, no overflow ancestor, `scrollWidth == innerWidth`, no photo edge visible, image loaded, reduced motion, Tab walk, console clean, screenshots at progress 0 / 0.5 / 1, at 1920x1080, 1280x650, 820x1180, 390x844, 390x667.
