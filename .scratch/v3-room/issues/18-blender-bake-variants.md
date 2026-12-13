# 18: Bake sunset, dusk, night and lamp-on variants

**Phase:** B

**What to build:** Bake the other times of day (same UVs, new textures) and a night version with the lamp lit. Export the texture sets next to `room.glb`. If time is short, only the night and lamp-on versions matter (they carry the story). Done by the Owner. Claude writes the guide, answers questions and looks at pictures the Owner shares (screenshots, renders). Keep `.blend` and renders outside the repo: `D:\Projects\portfolio-assets\v3\`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 17

**Status:** ready-for-human

- [ ] A texture set exists for each time of day.
- [ ] Names follow the guide (`room-morning`, `room-sunset`, `room-dusk`, `room-night`, `room-night-lamp`).
- [ ] File sizes are written down.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
