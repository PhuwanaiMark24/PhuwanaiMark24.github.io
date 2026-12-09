# 13: QA round 1

**What to build:** Check the whole round: reduced motion on every scene, mobile crops, keyboard-only walk, Lighthouse (Performance and Accessibility), `scripts/check-output.sh` extended with `/` and `/skip` (story page has a `/skip` link and `<noscript>`, `/skip` indexable, nine room images served, Styleguide still noindex, no `[[TODO`). Record the results in the PR. Owner reviews the whole branch before merge to `main`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 01–12

**Status:** ready-for-agent

- [ ] `npm test`, `npm run lint`, `npm run build`, `check-output.sh`, `check-no-todo.sh` pass.
- [ ] Add Open Graph metadata for `/` (title, description, `og:image` from an existing room image, `og:type`) and check it in the page head. The site has none today (root layout sets only title and description).
- [ ] Lighthouse scores recorded (note any drop vs v1.1).
- [ ] Scene 0 door on a portrait screen (phone): check whether the hinge axis (`doorPhoto.hingeAt`) is off screen. If it is, align the photo to the right so the hinge and the right jamb are visible.
- [ ] Every scene verified with reduced motion on.
- [ ] Manual list from the spec completed.
- [ ] Docs: update `docs/v2` ticket status and note any follow-ups for round 2.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
