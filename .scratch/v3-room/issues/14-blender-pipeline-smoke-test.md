# 14: Smoke test: one tiny object from Blender to a web page

**Phase:** B

**What to build:** Make a very small scene (a cube and a plane, one baked texture), export it as `.glb`, open it in any glTF viewer. Later ticket 20 shows it in the browser. The point is to find pipeline problems in week one. Done by the Owner. Claude writes the guide, answers questions and looks at pictures the Owner shares (screenshots, renders). Keep `.blend` and renders outside the repo: `D:\Projects\portfolio-assets\v3\`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 13

**Status:** ready-for-human

- [ ] A `.glb` exists and opens in a viewer.
- [ ] The texture is visible (not black or pink).
- [ ] The Owner wrote down anything that surprised him in the guide.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
