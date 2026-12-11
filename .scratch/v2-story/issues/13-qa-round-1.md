# 13: QA round 1

**What to build:** Check the whole round: reduced motion on every scene, mobile crops, keyboard-only walk, Lighthouse (Performance and Accessibility), `scripts/check-output.sh` extended with `/` and `/skip` (story page has a `/skip` link and `<noscript>`, `/skip` indexable, nine room images served, Styleguide still noindex, no `[[TODO`). Record the results in the PR. Owner reviews the whole branch before merge to `main`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 01–12

**Status:** done (9 Dec 2026) — Owner reviews the whole branch before merge. Results and open items: `docs/v2/v2-decisions-2026-12-08.md` (ticket 13 block and "รายการค้างก่อน merge").

- [x] `npm test` (224), `npm run lint`, `npm run build`, `check-output.sh` (URL mode on port 3210) and `check-no-todo.sh` pass.
- [x] Add Open Graph metadata for `/` (title, description, `og:image` from an existing room image, `og:type`) and check it in the page head. The site has none today (root layout sets only title and description).
- [x] Lighthouse scores recorded. Only the loader state of `/` is measured (the page reloads). No comparison with v1.1 (Owner's call); before/after of this ticket instead: no drop.
- [x] Scene 0 door on a portrait screen (phone): the door photo box is as wide as the screen, so the hinge and right jamb are visible; check that, while the door swings, no cream gap shows at the top or bottom (on a phone the box is only as tall as the screen, so the shrinking free edge may leave a thin gap). If it does, make the box taller on narrow screens.
- [x] Extend `scripts/check-output.sh` to check `/skip`: status 200, no `[[TODO` Placeholder, and indexable (the real text now lives on `/skip`; `/` holds only sr-only text and the client shell).
- [x] Browser check script: **kept outside the repo** (Owner's decision), so no `scripts/check-story-browser.mjs`. Checked scene 1 at 90% (also scenes 0, 5, 6). Original wording: (e.g. `scripts/check-story-browser.mjs`, Edge/Chrome headless over CDP, no new package) that scrolls scene 1 to 90% of its track and checks: camera scale is `deskZoom.finalScale`, the DOM screen has opacity 1 and is on top at its centre (`elementFromPoint`), and all three Polaroids have opacity 1 and a `rotate` of +3, -2 and +1 degrees. Why: the Vitest mocks of GSAP cannot see how CSS and GSAP interact (ticket 09 shipped `transition-all` on the Polaroids, which hid one and removed all tilts, and the mocked tests passed).
- [x] Every scene verified with reduced motion on (scenes 0, 1, 5, 6 at 1280×720, 390×844, 768×1024; scenes 2–4 are still cards).
- [x] Manual list from the spec completed. Keyboard walk measured at 1280×720 only; not yet walked at phone size.
- [x] Docs: update `docs/v2` ticket status and note any follow-ups for round 2.
- [x] Only story or v1 tokens used; no arbitrary values.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of each new or changed component, its props and the React concept used.

## Found and fixed in this ticket
- Tab could skip the door: scenes 1–6 are now `inert` while the page is locked.
- Door box on portrait screens: `--door-min-height` 130% (`min-h-door`).
- Mobile `scrollWidth` 394 → 390: `mx-4` on `StillCard`.
- Open Graph for `/` (domain from `site.url` = the Production URL in BRIEF §8).

## Follow-ups (not fixed; Owner decides before merge or in round 2)
- Door seams on a phone at x≈30 / x≈362 (the photo is cropped with `object-cover`, the cut lines are % of the box).
- Chapter tab 05 covers ~20px of the third Polaroid at 820×1180.
- Polaroid boxes overlap 2–7px at their tilted corners at 1920×1080 and 820×1180 (content does not collide).
- Wording "privacy notice" (scene 6) vs "privacy policy" (`lib/contact-schema.ts`, `/skip`): decide before merge.
- Duplicate Vercel project `portfolio-v1`: close it or unlink the repo.
- Vercel Preview variables must not be tied to one branch.
