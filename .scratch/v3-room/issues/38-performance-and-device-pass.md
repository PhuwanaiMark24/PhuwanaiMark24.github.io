# 38: Performance and real-device checklist

**Phase:** E

**What to build:** Write `docs/RELEASE-v3.md`: Lighthouse on mobile (budgets from DESIGN-v3), the size of the `.glb` and textures, a run on a real phone and a real older laptop, a keyboard-only walk, a screen reader try, the no-WebGL and reduced-motion paths. Report numbers to the Owner. If a budget fails, lower the tier before removing the fallback.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 36

**Status:** needs-triage

- [ ] Real numbers are reported (not copied from v1).
- [ ] Each item of the checklist has a result.
- [ ] The Owner decided what to do about any miss.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
