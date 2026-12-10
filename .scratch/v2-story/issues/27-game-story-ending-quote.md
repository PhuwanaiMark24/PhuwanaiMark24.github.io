# 27: Game story ending quote and fade back to the shelf

**Status:** done (round 2, branch v2-round2). Part of `StainedStory` (ticket 21).

**Words (content/story.ts `stainedQuote`, the Owner's, no colon):**
1. The story seems to have ended, and every wish has come true.
2. But for me and my partner, it is only just beginning.

The Owner's Thai original is "เรื่องราวที่ดูเหมือนจะจบลง และสมหวัง แต่สำหรับผมและคู่หู มันกำลังเริ่มต้นต่างหาก". The English is to be confirmed by the Owner.

**Built:** after picture 11 rests, a black layer (`bg-void`) goes to 50% (token plus the existing `vignette`, no new gradient). Line 1 fades and rises, a 5vh pause, line 2 follows, both rest about 60vh (Instrument Serif `font-display`, `text-quote` on wide screens, light `text-paper`). Then the layer fades out (20vh) and shows the shelf at the whole view with the three frame buttons. Text is real (not in the picture), is in the sr-only list and on `/skip`.

**Known limits:** on a phone the quote sits over a small picture and the tabs at the right edge take 48px of padding.
