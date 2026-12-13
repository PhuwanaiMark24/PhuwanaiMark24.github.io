# 19: 3D packages and the glb optimise script

**Phase:** C

**What to build:** Say which packages are needed and why (three, @react-three/fiber, @react-three/drei, and a glTF compression tool), after reading each one's docs and peer dependencies against React 19.3 and Next 16.4. **The Owner installs them.** Add `scripts/optimise-glb.mjs` (or a documented command) that compresses and resizes a `.glb`, and a size check against the budget in DESIGN-v3. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 02, 14

**Status:** needs-triage

- [ ] The Owner approved each package before install.
- [ ] Versions are pinned like gsap is.
- [ ] A size check fails when the `.glb` is over budget.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
