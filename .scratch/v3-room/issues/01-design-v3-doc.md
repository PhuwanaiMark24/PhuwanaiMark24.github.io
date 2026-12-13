# 01: Write DESIGN-v3.md

**Phase:** 0

**What to build:** Turn the open decisions in `docs/v3/ROADMAP.md` into `docs/v3/DESIGN-v3.md`: the exceptions v3 may take from DESIGN.md and DESIGN-v2 (3D layer only), whether v3 may reuse v2 dialogs (recommended: no), the rule for how the day passes, performance and size budgets, quality tiers (high, low, none), and what counts as a hotspot. Ask the Owner the open questions first (one to four at a time).

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** —

**Status:** ready-for-agent

- [ ] The Owner answered every open decision and approved the file.
- [ ] Budgets are numbers the Owner confirmed, not guesses.
- [ ] The file says which parts of v3 may import from `components/story/` (default: none).
- [ ] Written like DESIGN-v2: a scope section, an exceptions table, tokens to add.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
