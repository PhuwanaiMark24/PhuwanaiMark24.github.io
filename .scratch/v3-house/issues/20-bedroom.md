# 20: Bedroom and stairs

**Phase:** B

**What to build:** Stairs up, bed, bedside table with `alarm_clock` (pink, separate for its animation), a small `key` object, the locked study door `door_study`, the balcony door `door_balcony` and the big curtain window `window_bedroom` next to it (2.5 m wide, floor to 2.4 m, already cut in the blockout; model the large curtains here). Night look. The certificate frame is not in the bedroom any more: it hangs in the study (ticket 21). Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 14

**Status:** ready-for-human

- [ ] Alarm clock and key are separate objects.
- [ ] `door_balcony` and the big curtain window `window_bedroom` are kept, with large curtains.
- [ ] `hs_*` names set.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
