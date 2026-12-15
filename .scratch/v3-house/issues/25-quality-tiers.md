# 25: Capability check and quality tiers

**Phase:** C

**What to build:** Pure function `tiers.ts`: WebGL, reduced motion, device memory, cores, screen, touch → `high`, `low` or `none`. `none` goes to `/story` or `/details`. `low` sets texture size, pixel ratio and turns off effects. Thresholds from DESIGN-v3. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 24

**Status:** done (2026-12-15)

**Decisions (2026-12-15, Owner)**
- `none` shows a short message and real links to `/details` and `/story` on `/house` itself. No redirect.
- Memory <= 2 GB or cores <= 2 gives `none` (ADR-0004). Missing values never count as bad.
- No manual switch in v3.0. Only a development-only `?tier=high|low|none` override.
- Reference phone for `low`: [[TODO: Owner phone model]] (notes only, never on the site).

- [x] Tests for each tier and missing values. Note: `__tests__/house-tiers.test.ts` covers each tier, missing and nonsense values, and values exactly on each threshold. `house-read-capabilities.test.ts` and `house-tier-wiring.test.tsx` cover the reading of the device, the hook, the fallback and the loader.
- [x] Reduced motion always gives `none`. Note: tested in `pickTier` (also with missing memory) and in the hook, which follows a change of the setting and removes its listener on unmount.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets). Note: after part 3, `npm test` = 61 files, 684 tests passed. Lint and build pass. `bash scripts/check-output.sh` and `bash scripts/check-no-todo.sh` pass (new step 4b checks the skip link and the fallback link in the server HTML of `/house`).
- [x] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses. Note: given in the report of each part, not stored in this file.
- [x] `none` shows a short message and real links on `/house`, no redirect, and the Canvas code is never loaded on `none` (test with a Canvas stand-in). ADR-0004 decision 5 says so.
- [x] Checked in a real browser by the Owner (`npm run dev`). Note: `?tier=high` shows the boxes, orbit works, the FPS counter shows, no console error. `?tier=low` shows the boxes, no console error. `?tier=none` shows no canvas and no FPS counter, only the short message and the two links (Open the plain page, Watch the story). The first Tab press shows the skip link "Skip to the plain page" and Enter goes to `/details`. This proves the three tiers through the `?tier=` override only. It does not prove a real reduced motion setting, a device without WebGL, or the thresholds on a real phone (see the notes below).

**Open notes (2026-12-15)**
- Must check the `/story` link in `HouseFallback` once `/story` exists (ticket 33). v2 still lives at `/` now, so the "Watch the story" link gives 404 until then. `/house` is hidden, so no visitor is hit.
- The thresholds in `components/house/tiers.ts` are a first guess. Check them on the reference phone [[TODO: Owner phone model]] in ticket 43.
- `?tier=high|low|none` works only when `NODE_ENV` is `development`. `high` forced on a machine without WebGL will not draw.
- `/code-review` (low) returned empty again on this ticket's files (it ran about 7 seconds), so the code was not reviewed by the tool. A person has to read the diff.
- `/story` link check: "Watch the story" in `HouseFallback` is a 404 until `/story` exists. Check it when v2 moves to `/story` (ticket 33).
- Not yet seen in a real browser: a real reduced motion setting (the Owner used the `?tier=` override), a device without WebGL, and a real phone.
- `tierSettings` values other than `dpr` (`textureSize`, `effects`, `embedTv`) are not used yet. Tickets 31 to 36 read them.
- Context lost while playing is not handled here (ticket 36).
