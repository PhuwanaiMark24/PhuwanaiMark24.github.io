# 15: Block out the work room

**Phase:** B

**What to build:** Using the v2 room pictures (`public/story/rooms/`) as a reference, model the room in plain shapes: floor, walls, bay window, desk, chair, bookshelf, corkboard, picture frame, wall shelf, and a **TV with a TV stand** (new, it is not in the v2 pictures; the Owner decides where). Proportions and positions matter, detail does not. Decide and fix the scale and where the camera stands. Done by the Owner. Claude writes the guide, answers questions and looks at pictures the Owner shares (screenshots, renders). Keep `.blend` and renders outside the repo: `D:\Projects\portfolio-assets\v3\`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 14

**Status:** ready-for-human

- [ ] Every hotspot object exists with its `hs_` name, even as a box.
- [ ] The room fits a camera standing near the door side.
- [ ] The Owner looked at it from the camera spot and it matches the v2 feeling.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
