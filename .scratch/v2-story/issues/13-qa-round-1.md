# 13: QA round 1

**What to build:** Check the whole round: reduced motion on every scene, mobile crops, keyboard-only walk, Lighthouse (Performance and Accessibility), `scripts/check-output.sh` extended with `/` and `/skip` (story page has a `/skip` link and `<noscript>`, `/skip` indexable, nine room images served, Styleguide still noindex, no `[[TODO`). Record the results in the PR. Owner reviews the whole branch before merge to `main`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 01–12

**Status:** ready-for-agent

- [ ] `npm test`, `npm run lint`, `npm run build`, `check-output.sh`, `check-no-todo.sh` pass.
- [ ] Add Open Graph metadata for `/` (title, description, `og:image` from an existing room image, `og:type`) and check it in the page head. The site has none today (root layout sets only title and description).
- [ ] Lighthouse scores recorded (note any drop vs v1.1).
- [ ] Scene 0 door on a portrait screen (phone): the door photo box is as wide as the screen, so the hinge and right jamb are visible; check that, while the door swings, no cream gap shows at the top or bottom (on a phone the box is only as tall as the screen, so the shrinking free edge may leave a thin gap). If it does, make the box taller on narrow screens.
- [ ] Extend `scripts/check-output.sh` to check `/skip`: status 200, no `[[TODO` Placeholder, and indexable (the real text now lives on `/skip`; `/` holds only sr-only text and the client shell).
- [ ] Add a browser check script (e.g. `scripts/check-story-browser.mjs`, Edge/Chrome headless over CDP, no new package) that scrolls scene 1 to 90% of its track and checks: camera scale is `deskZoom.finalScale`, the DOM screen has opacity 1 and is on top at its centre (`elementFromPoint`), and all three Polaroids have opacity 1 and a `rotate` of +3, -2 and +1 degrees. Why: the Vitest mocks of GSAP cannot see how CSS and GSAP interact (ticket 09 shipped `transition-all` on the Polaroids, which hid one and removed all tilts, and the mocked tests passed).
- [ ] Every scene verified with reduced motion on.
- [ ] Manual list from the spec completed.
- [ ] Docs: update `docs/v2` ticket status and note any follow-ups for round 2.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
