# 27: Time of day: the day passes as you explore

**Phase:** C

**What to build:** A pure function that maps the set of hotspots already opened to a time of day (rule from DESIGN-v3, proposal in STORY-TIMELINE). Swap the baked textures with a short cross-fade. At night the lamp works and shows the lamp-on version. This is the first thing cut if time runs out. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 26, 18

**Status:** needs-triage

- [ ] The rule is a tested pure function.
- [ ] Opening the same hotspot twice does not move the light twice.
- [ ] Texture swap does not leave a frame with no texture.
- [ ] The window shows the sky for the time of day.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
