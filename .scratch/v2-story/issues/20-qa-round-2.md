# 20: QA round 2

**What to build:** Reduced motion on scenes 2-4, mobile crops, keyboard walk, browser script for all three scenes, extend `scripts/check-output.sh`, update `v2-decisions`, `figma-and-assets`, `v2-content-draft`. Remember: `check-no-todo.sh` must pass.

Spec: v2 round 2 (`../spec-round2.md`). Design: `docs/v2/DESIGN-v2.md`. Draft number: 2.07.

**Blocked by:** 15, 17, 19

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff

- [ ] Only story or v1 tokens used; no arbitrary values; spacing only from the theme numbers.
- [ ] Reduced motion: final state shown still.
- [ ] Content added to `content/story.ts` and shown on `/skip`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] One browser run (see spec-round2 "Tests"); numbers and screenshots reported to the Owner.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
