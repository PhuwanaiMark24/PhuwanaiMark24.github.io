# 30: The TV screen: the story inside the 3D scene

**Phase:** D

**What to build:** Place the page on the `screen_tv` plane using drei's HTML component with a 3D transform, aligned to the screen mesh. The iframe loads only after the camera arrives at the TV and is removed when the Visitor leaves. Before that the screen is a static dark or a still frame.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 29, 23

**Status:** needs-triage

- [ ] No request for `/story` is made before the Visitor goes to the TV.
- [ ] The screen lines up with the TV on desktop and a window resize.
- [ ] Removing the iframe leaves no running timers (checked).
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
