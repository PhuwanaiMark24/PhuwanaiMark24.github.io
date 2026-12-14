# 36: TV on phones, and every fallback path

**Phase:** D

**What to build:** On touch and tier `low` the TV opens `/story` full screen with a way back to chapter 8. Tier `none` goes to `/story` or `/details`. A skip link to `/details` is always reachable by keyboard. Test or document each path.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 35, 25

**Status:** needs-triage

- [ ] No iframe on a phone.
- [ ] Browser Back returns to the house.
- [ ] Each fallback path checked.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
