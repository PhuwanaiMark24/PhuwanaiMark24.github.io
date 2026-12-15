# 24: 3D packages and the hidden /house route

**Phase:** C

**What to build:** Propose exact packages and versions (three, @react-three/fiber, @react-three/drei, gltf-transform CLI as a dev tool) after checking peer dependencies against React 19.3 and Next 16.4. **The Owner installs.** Add `/house` (noindex, not linked) with a client-only Canvas and show the smoke-test `.glb` from ticket 13. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 02, 13

**Status:** done (2026-12-15)

- [x] The Owner approved each package. Note (2026-12-15): approved and installed `three@0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`, `@types/three@0.187.0` (exact versions). `@gltf-transform/cli` is not installed (run it with `npx` when compressing assets). `r3f-perf` is not used. `<StatsGl />` is not used (it pulls a second copy of three).
- [x] Canvas mounts and unmounts cleanly in Strict Mode. Note: checked in headless Edge against `next dev` (Strict Mode on) and `next start`. One R3F canvas on load and one again after leaving to `/privacy` and coming back, no console error. `useFileExists` cancels its request on cleanup (unit test, including Strict Mode). The check script was a one-off in the scratchpad, it is not in the repo (`scripts/check-browser.mjs` only drives the story page).
- [x] `/house` is `noindex`; build and `check-output.sh` pass. Note: `<meta name="robots">` is `noindex, nofollow`. `check-output.sh` got a new step 4b for `/house` (200, no `[[TODO`, noindex and nofollow). `npm run build` and `bash scripts/check-output.sh` passed on a fresh build, and `bash scripts/check-no-todo.sh` passed too.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets). Note: `npm run lint` passes. `npm run build` passes. `npm test` = Test Files 58 passed (58), Tests 644 passed (644), run by the Owner with no dev server running. The Owner also opened `/house` in dev: the boxes show, the camera orbits and zooms, the console has only the `THREE.Clock` deprecation warning and no "multiple instances of three".
- [x] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses. Note: given in the report of the session, not stored in this file.
**Follow-up (not a box):** not tested with the real smoke glb from ticket 13. Test it when the first real `house.glb` is exported in ticket 23. Only a one-triangle `.glb` made for the test loaded fine, and a missing file falls back to the boxes. To try it, copy the file to `public/house/_dev/` (ignored by git) and open `/house?glb=1` in `npm run dev`.

**Open notes (2026-12-15)**
- `/code-review` (low) on this ticket's files returned an empty result, so the code was not reviewed by the tool. A person has to read the diff.
- `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` is logged twice in dev and in production. It comes from `@react-three/fiber@9.8.2` with `three@0.187.0`. It is a warning, not an error. Upgrade fiber when a fixed version exists.
- With `?glb=1` in dev and no file, the browser itself logs one `404` for `house-smoke.glb` (the HEAD probe). The page still works. Dev only.
- The earlier `story-dialog-strict.test.tsx` timeout (one full run, 643 of 644) was caused, according to the Owner, by a leftover `next dev` on port 3300 (PID 42656, now stopped). With no dev server running the full run is 644 of 644.

**Backlog**
- Chore: run `npm audit fix` (no `--force`) as a separate commit. `cross-spawn` 7.0.6 is shared by eslint and drei (through `cross-env`).
