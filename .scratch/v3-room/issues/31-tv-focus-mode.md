# 31: TV focus mode: enter, use, exit

**Phase:** D

**What to build:** Pressing the TV zooms the camera to the screen. Wheel and touch go to the story inside, not to the camera. A visible Exit button and the Esc key leave. Focus moves into the story and comes back to the TV hotspot. If this gets unstable, fall back to a plain link (see the cut list).

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 30

**Status:** needs-triage

- [ ] Scroll inside the TV does not move the 3D camera.
- [ ] Keyboard users can enter and leave.
- [ ] Exit always works, even while the story is in its locked first scene.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
