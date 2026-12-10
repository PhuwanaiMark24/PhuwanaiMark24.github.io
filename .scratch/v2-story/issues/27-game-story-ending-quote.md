# 27: Game story ending quote and fade back to the shelf

**Status:** done (round 2, redone on 10 Dec 2026). Part of `StoryDialog` (ticket 21).

**Words (content/story.ts `stainedQuote`, the Owner's, no colon):**
1. The story seems to have ended, and every wish has come true.
2. But for me and my partner, it is only just beginning.

The Owner's Thai original is "เรื่องราวที่ดูเหมือนจะจบลง และสมหวัง แต่สำหรับผมและคู่หู มันกำลังเริ่มต้นต่างหาก". The English is to be confirmed by the Owner.

**Built:** after scene 11 (a press, or 10 seconds after its caption is whole) the picture fades to black. The quote page has no caption. Pressing the stage before line 2 is whole does nothing; after it, a press closes the dialog with the short fade. Original timing, if nobody presses: after picture 11 has rested the picture fades to black (1.5s), line 1 fades in and rises (0.9s), 0.8s pause, line 2 follows, both rest 5s (Instrument Serif `font-display`, `text-quote`, `text-paper`, centred on black). Then the whole dialog fades out (1.2s) and closes, and focus goes back to the controller button, so the shelf is seen at the controller stop as before. The end page has the close button and "Back to the shelf" (no wait). Closing before the end shows no quote, only a 0.3s fade. The text is real, is in the sr-only list and on `/skip`.

**Known limits:** on a phone the quote is two lines of `text-h1` and wraps to four or five lines.

## Bug: controls hidden in dev (fixed)

Symptom: only picture 1 showed. No counter, no caption, the X and the stage did not answer, and the slow zoom ran.
Cause: the cross fade gives the pictures `zIndex` 1 or 2, but the pictures layer was not its own stacking context, so a picture could paint over the stage button, the captions, the counter and the X, and take the clicks.
Prevention: the pictures layer is `z-0 isolate`; the stage, captions and counter are `z-10`, the curtain `z-20`, the close button `z-30`. Fail-safes: a timer shows the dialog and sets `started` a second after the opening should end; another makes the caption whole a second after it should be. Both are cleared in cleanup. Tests: `__tests__/story-dialog-strict.test.tsx` (real GSAP in Strict Mode, with and without) and its structural test of the z-order.
