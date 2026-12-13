# 22: Load the room: loading screen and error handling

**Phase:** C

**What to build:** Load the `.glb` and the right texture size for the tier. A loading screen with `loaderQuote` and a thin progress line. If loading fails or takes too long, show a message and go to the fallback. No sound. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 21

**Status:** needs-triage

- [ ] Progress is real (from the loader), not a fake timer.
- [ ] A failed load never leaves a blank page.
- [ ] The loader text is only `loaderQuote`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
