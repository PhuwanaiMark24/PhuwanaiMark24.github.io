# 03: Add v3 words and rules to GLOSSARY, CLAUDE.md and BRIEF

**Phase:** 0

**What to build:** Add the v3 terms to `GLOSSARY.md` (House, Room, Hotspot, TV, Time of day, Quality tier, Fallback) and, after ADR-0004 is accepted, update the roadmap note, structure list and rules in `CLAUDE.md` and the route table in `BRIEF.md`. Use the same style as the v2 entries.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] Each new term has an `_Avoid_` line.
- [ ] CLAUDE.md still says: no Route Handler or middleware without an ADR.
- [ ] No old text is deleted that is still true.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
