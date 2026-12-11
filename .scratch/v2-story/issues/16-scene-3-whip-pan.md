# 16: Scene 3: whip-pan and zoom stops

**What to build:** Photo slides in from the left at the start of the track, stepped blur, then two zoom stops (books, controller), scale at most 1.5, `lampCameraShift`. Chapter card with epigraph "The only hope in code: never stop thinking new."

Spec: v2 round 2 (`../spec-round2.md`). Design: `docs/v2/DESIGN-v2.md`. Draft number: 2.03.

**Blocked by:** 14 (ChapterCard)

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff

- [ ] Only story or v1 tokens used; no arbitrary values; spacing only from the theme numbers.
- [ ] Reduced motion: final state shown still.
- [ ] Content added to `content/story.ts` and shown on `/skip`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] One browser run (see spec-round2 "Tests"); numbers and screenshots reported to the Owner.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
