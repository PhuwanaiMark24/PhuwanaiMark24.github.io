# 33: v2 at /story (no behaviour change)

**Phase:** D

**What to build:** Add `/story` with today's story. Update v2 internal links and `returning.ts` so they work from `/story`. `/` stays v2 until ticket 42.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 02

**Status:** needs-triage

- [ ] All existing tests pass or only change the path.
- [ ] `/skip` redirect still works.
- [ ] `check-output.sh` knows `/story`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
