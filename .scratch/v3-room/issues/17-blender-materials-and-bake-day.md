# 17: Materials, UVs and the morning bake

**Phase:** B

**What to build:** Unwrap UVs and give simple materials. Bake the morning lighting into textures (a few textures, each at most 2048 by 2048, grouped by object). Export `room.glb`. This is **the 24 Dec gate**: if it is not close, switch to the fallback in `ROADMAP.md`. Done by the Owner. Claude writes the guide, answers questions and looks at pictures the Owner shares (screenshots, renders). Keep `.blend` and renders outside the repo: `D:\Projects\portfolio-assets\v3\`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 16

**Status:** ready-for-human

- [ ] `room.glb` loads in a viewer with the baked light.
- [ ] Texture sizes and the file size are written down.
- [ ] The same UV layout is kept so later bakes swap in.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
