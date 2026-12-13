# 34: v2 embed mode for the TV

**Phase:** D

**What to build:** `/story?embed=1`: what skip, the leave transition and chapter tabs do inside the TV, and how the page tells the parent it ended. Small and behind the flag.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 33

**Status:** needs-triage

- [ ] Normal `/story` behaves exactly as before.
- [ ] Leaving from inside the TV never traps the Visitor.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
