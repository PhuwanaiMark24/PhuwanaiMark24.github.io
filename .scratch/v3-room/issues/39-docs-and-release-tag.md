# 39: Docs, PR and the v3.0.0 tag

**Phase:** E

**What to build:** Update README, BRIEF, CLAUDE.md and GLOSSARY for what is real. Write the PR text (like `docs/RELEASE-v2.md`). CI is green. **The Owner merges and tags `v3.0.0`.** Note in the PR what is planned for v3.1 and what is not done. Plan the v3 course (like the v1 and v2 courses) as a separate task.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 38, 37, 35

**Status:** needs-triage

- [ ] Docs describe only what exists.
- [ ] The Owner merged and tagged.
- [ ] The v3.1 list is written in the roadmap.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
