# 13: Blender setup, units and naming rules

**Phase:** B

**What to build:** Install Blender (current stable release from blender.org, check the version and write it down). Set metric units and a project folder outside the repo. Claude writes `docs/v3/blender-guide.md`: the naming rules (`hs_laptop`, `hs_notebook`, `hs_shelf`, `hs_board`, `hs_window`, `hs_tv`, `hs_lamp` for every hotspot object, `screen_tv` for the TV screen plane), collections, and the export settings. Done by the Owner. Claude writes the guide, answers questions and looks at pictures the Owner shares (screenshots, renders). Keep `.blend` and renders outside the repo: `D:\Projects\portfolio-assets\v3\`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** —

**Status:** ready-for-human

- [ ] Blender opens and the Owner can move a cube.
- [ ] The guide lists the naming rules the code will rely on.
- [ ] Version and settings are written in the guide.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
