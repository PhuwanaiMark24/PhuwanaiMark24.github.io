# 21: Scene 3b: stained glass game story (11 frames)

**Status:** done (round 2, branch v2-round2).

**What it is:** after the PLAYING stop in scene 3 a dark layer (`StainedStory`) fades over the sticky stage, eleven stained glass pictures cross fade one over the other, then the closing quote (ticket 27), then the layer fades out and the shelf is back at the whole view with its three frames.

**Built:**
- `components/story/StainedStory.tsx`, numbers in `motion.ts` (`stained`, `shelfLayerTimes`, `shelfTrackVh`, `stainedFramesToLoad`, `stainedSkipTop`), data in `content/story.ts` (`stainedFrames`, 2048x1143).
- One sticky stage, no new pin. The layer has its own scrubbed ScrollTrigger on the same track. The shelf timeline keeps counting in "old tracks" (1 = 400vh) and the backing out to the whole shelf happens under the opaque layer (30vh after it starts).
- Values (vh): enter 20, hold 20, cross 20 per picture, quote 90 (rest after line 2 is 60), exit 20. Layer = 550vh. Track 500vh -> 1006vh (`--spacing-shelf-scroll`). Zoom 1 to 1.06 per picture. Scrub 0.6.
- Loading: nothing on first view. 150vh before the layer the first 2 pictures mount, then the one on screen plus 2 ahead. A picture fades in by CSS on the `<img>` once loaded, and at most 3 pictures stay stacked, so the one before stays in view while the next loads.
- Wide screens cover, narrow ones (below 16:9) show the whole picture (no crop), dark bars above and below.
- Skip button inside the layer (top left, 48px, SkipForward), scrolls to the end of the fade-out. While the layer shows, the shelf (`inert`) cannot take Tab or clicks.
- Reduced motion: no tall track, one still picture (stained-11) with the quote and the sr-only list. `/skip` has the list, the quote and one lazy picture.
- Words: the 11 descriptions are an sr-only list outside the layer. No game, character or brand names. No colons.

**Measured (headless Chrome, production build):** first view fetches 0 stained files. Bytes (all 5 screens equal) at 170vh 495 KB, 310vh 787 KB, 510vh 2.29 MB, 720vh and after 3.16 MB. No horizontal overflow, console clean. Shelf zoom max stays 1.5.

**Known limits:**
- On a phone held upright the picture is about 220px high (full width, 16:9), so the characters are small. Options if the Owner wants more: zoom per frame to a focus point (needs a focus point per picture), or a cover crop that pans sideways.
- Skip with the Enter key and the real frame rate on a throttled phone were not measured in this round.
- With reduced motion the Skip button does not exist (there is no layer).
