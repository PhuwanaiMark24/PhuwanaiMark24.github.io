# 34: Room content and content tests

**Phase:** E

**What to build:** Create `content/room.ts` only for text the room needs that does not exist yet (the look-around hint, hotspot labels). Everything else is read from `content/story.ts`. Missing text stays `[[TODO: owner writes]]` until the Owner writes it. Extend the no-colons, no-pipe and no-game-name tests to cover it.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 26

**Status:** needs-triage

- [ ] The new text is in the tests' scope.
- [ ] No fact appears that is not already in `content/story.ts` or written by the Owner.
- [ ] `check-no-todo.sh` passes.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
