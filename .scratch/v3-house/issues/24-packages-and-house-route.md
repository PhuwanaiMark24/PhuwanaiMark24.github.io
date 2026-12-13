# 24: 3D packages and the hidden /house route

**Phase:** C

**What to build:** Propose exact packages and versions (three, @react-three/fiber, @react-three/drei, gltf-transform CLI as a dev tool) after checking peer dependencies against React 19.3 and Next 16.4. **The Owner installs.** Add `/house` (noindex, not linked) with a client-only Canvas and show the smoke-test `.glb` from ticket 13. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 02, 13

**Status:** needs-triage

- [ ] The Owner approved each package.
- [ ] Canvas mounts and unmounts cleanly in Strict Mode.
- [ ] `/house` is `noindex`; build and `check-output.sh` pass.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
