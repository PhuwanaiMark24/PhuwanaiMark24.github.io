# 21: Scene 3b: stained glass game story (11 frames)

**Status:** done (round 2, redone on 10 Dec 2026). The first version was a 550vh scrolled layer. The Owner replaced it: the story now plays only when the Visitor presses the controller.

**What it is:** the ring on the controller in scene 3 is a button ("Open the game story", Play icon, hint "Tap the controller"). It opens `StoryDialog`, a full screen native dialog. Scene 3 is back to its 500vh track and its old order (whip-pan, books, controller, overview with three frames, scene 4).

**Built:**
- `components/story/StoryDialog.tsx`, numbers in `motion.ts` (`story`, `storyFramesToLoad`), words in `content/story.ts` (`stainedFrames` 2048x1143, `stainedQuote`, `stainedLabels`).
- The ring button is in the photo's layer (placed by % of the 2560x1429 photo), hidden with autoAlpha until the camera stops on the controller (so it cannot take focus or clicks before), and it stays through the overview. The hint goes with the PLAYING card.
- Loading: nothing is fetched on page load. Focus, hover or touch on the ring fetches pictures 1 and 2; while the dialog plays the one on screen and two ahead are mounted (never unmounted).
- Opening: black fades in (0.4s), two curtain halves (6 narrow stripes each, two tones of the `stamp` token, no gradient) slide to the sides (1.6s, power2.inOut), then it plays.
- Playing (revised 10 Dec 2026): the whole stage is one button ("Next scene"), so a press anywhere goes to the next picture (not during the curtain, one scene per press, 250ms debounce). Pictures stay whole (`object-contain`), slow zoom 1 to 1.05 over 12s, the next fades in over the old one for 1.2s (a press during it jumps the old one to whole and starts the next fade). Close button (X), 11 dots (wide screens only, can go back), counter, swipe 48px (left next, right back), arrows, Enter and Space (next), Esc. No pause or arrow buttons any more.
- Captions: `caption` of each frame in `content/story.ts` (the Owner's draft, to be edited by the Owner). White Special Elite text (`text-on-accent`) on a `bg-void/70` plate, bottom and centre (`bottom-24`, 32 to 40 characters wide), above the dots. The old caption fades in 0.3s, the new one comes 0.4s after the picture starts to change, over 0.6s, rising 8px. Reduced motion: just there. Also the main text of the list on `/skip` and in the announcement "Scene n of 11. caption".
- Auto advance: 10s (`autoAdvanceSec`) after the caption is whole, the next scene comes. Any press, dot, swipe or arrow starts the count again in the new scene. A hidden tab does not count (it starts again on return). Scene 11 times out to the quote. Never with reduced motion. The timer is a `setTimeout` cleared in the effect's cleanup.
- Reading: empty alt on pictures, an sr-only list of the 11 descriptions, and a polite announcement "Scene 3 of 11" plus the description.
- Reduced motion: no curtain, no auto advance, no zoom, no caption fade; a press changes the scene at once; after picture 11 the quote is still on black.
- `/skip` keeps the list, the quote and picture 11 (lazy) from the same content.
- Focus goes to the stage button when the curtain is open, and back to the ring button when the dialog closes.

**Known limits (the Owner checks by eye):** curtain look and timing, autoplay rhythm, the buttons on a phone, the picture whole on a phone held upright (about 220px high on 390 wide), and the focus coming back to the controller. The dots are hidden on a phone (11 buttons of 48px do not fit). Esc closes at once, without the short fade. The caption is read on every picture only by eye (bright pictures rely on the dark plate). On a phone held upright the caption sits at `bottom-24`, which falls in the black bar under the picture.
