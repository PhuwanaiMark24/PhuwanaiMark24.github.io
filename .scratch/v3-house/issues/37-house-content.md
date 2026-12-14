# 37: content/house.ts and content tests

**Phase:** E

**What to build:** Only new v3 text (subtitles, labels, food, radio sign, garden signs, Look closer texts that do not exist yet). Everything else read from `content/story.ts`. Missing text stays `[[TODO: owner writes]]`. Extend no-colons, no-pipe and no-game-name tests.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 29

**Status:** needs-triage

- [ ] Every draft line in STORY-TIMELINE was approved or rewritten by the Owner.
- [ ] No invented fact.
- [ ] `check-no-todo.sh` passes.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
