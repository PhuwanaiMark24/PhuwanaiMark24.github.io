# 21: Scene 3b: stained glass game story (11 frames)

**Status:** done (round 2, redone on 10 Dec 2026). The first version was a 550vh scrolled layer. The Owner replaced it: the story now plays only when the Visitor presses the controller.

**What it is:** the ring on the controller in scene 3 is a button ("Open the game story", Play icon, hint "Tap the controller"). It opens `StoryDialog`, a full screen native dialog. Scene 3 is back to its 500vh track and its old order (whip-pan, books, controller, overview with three frames, scene 4).

**Built:**
- `components/story/StoryDialog.tsx`, numbers in `motion.ts` (`story`, `storyFramesToLoad`), words in `content/story.ts` (`stainedFrames` 2048x1143, `stainedQuote`, `stainedLabels`).
- The ring button is in the photo's layer (placed by % of the 2560x1429 photo), hidden with autoAlpha until the camera stops on the controller (so it cannot take focus or clicks before), and it stays through the overview. The hint goes with the PLAYING card.
- Loading: nothing is fetched on page load. Focus, hover or touch on the ring fetches pictures 1 and 2; while the dialog plays the one on screen and two ahead are mounted (never unmounted).
- Opening: black fades in (0.4s), two curtain halves (6 narrow stripes each, two tones of the `stamp` token, no gradient) slide to the sides (1.6s, power2.inOut), then it plays.
- Playing: each picture rests 4.5s and the next fades in over it for 1.2s, slow zoom 1 to 1.05, always whole (`object-contain`), black bars on a phone held upright. Controls: previous, pause/play, next, close, 11 dots (wide screens only) and a counter. Keys: arrows, Space (pause), Esc. Swipe 48px. A press restarts the count from that picture; a pause by the Visitor stays.
- Reading: empty alt on pictures, an sr-only list of the 11 descriptions, and a polite announcement "Scene 3 of 11" plus the description.
- Reduced motion: no curtain, no autoplay, no zoom, no pause button; next/previous change at once; after picture 11 the quote is still on black.
- `/skip` keeps the list, the quote and picture 11 (lazy) from the same content.
- Focus goes back to the ring button when the dialog closes.

**Known limits (the Owner checks by eye):** curtain look and timing, autoplay rhythm, the buttons on a phone, the picture whole on a phone held upright (about 220px high on 390 wide), and the focus coming back to the controller. The dots are hidden on a phone (11 buttons of 48px do not fit). Esc closes at once, without the short fade.
