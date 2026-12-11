# 10: Scene 5: sky crossfade, timeline cards, epigraph

**What to build:** Scene 5 crossfades `room-2-sunset` → `room-3-dusk` → `room-4-night` on scroll, shows the chapter card with epigraph ("Everything moves so fast, you forget who you are."), three timeline cards that appear in turn (340×112, tilt ±1.5° alternating; not-yet-shown = dashed outline), and a time badge (sunset/dusk/night). Clicking a card opens its long text (`v2-content-draft.md` §4). Not grayscale (E5 does not apply).

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04

**Status:** done locally (9 Dec 2026), waiting for the Owner to review the diff

- [x] Exact dates, titles and one-liners from the draft.
- [x] Long text opens by button (keyboard operable), reuses the same copy as `/skip`.
- [x] Time badge text changes with the state.
- [x] Reduced motion: final night state, all three cards visible.
- [x] Images ≤ ~300 KB each and lazily loaded.
- [x] Only story or v1 tokens used; no arbitrary values.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of each new or changed component, its props and the React concept used.

**Done in this ticket:** `SceneFive.tsx` and `EntryDialog.tsx` (a native `<dialog>`), the `sky` numbers in `motion.ts`, tokens in `globals.css` and `@custom-variant short`, `__tests__/scene-five.test.tsx`. Checked in Edge at 1280×650, 1280×900, 390×667, 390×844 and with reduced motion.
**Left open:** the Website long text ("scene by scene", see `v2-decisions-2026-12-08.md`, "รายการค้างก่อน merge"); the browser check script is ticket 13.
