# 28: Make v2 available at /story (no behaviour change)

**Phase:** D

**What to build:** Add `/story` that shows the same story as today's `/`. Update links inside v2 and `/details` that point to `/` (back link, return logic in `returning.ts`) so they work for both. `/` stays v2 until ticket 36. This ticket changes **no** v2 behaviour. Check the tests that mention the home page.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 02

**Status:** needs-triage

- [ ] All existing tests pass (or are updated only for the new path).
- [ ] `/story` and `/` behave the same.
- [ ] The old `/skip` redirect still works.
- [ ] `check-output.sh` knows `/story`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
