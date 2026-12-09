# 01: Story tokens, fonts and folders

**What to build:** Add the story-layer `@theme` tokens (paper, ink, tape, sticky-yellow/blue/pink/green, stamp, void, rule; two shadow levels; tilt scale −3°…+3°; motion durations fast/base/slow; two easings) to `app/globals.css`, load Instrument Serif (+ Italic) and Special Elite with `next/font/google` for the story route group only, and create the empty `components/story/` and `app/(story)/` structure. `/styleguide` shows the new tokens in a separate "Story tokens" block.

Before using the fonts, confirm each license from its Google Fonts page and report it to the Owner (DESIGN-v2 E1). Check `node_modules/next/dist/docs/` for `next/font` and route groups first. Values: `docs/v2/figma-and-assets.md`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Fonts' licenses confirmed and reported to the Owner in the PR description.
- [ ] Tokens live only in `@theme`, named by meaning. No arbitrary values anywhere.
- [ ] Fonts load only on the story route group; `/skip`, `/privacy`, `/styleguide` do not download them.
- [ ] Existing tests and pages unchanged.
- [ ] `/styleguide` renders the story tokens (still `noindex`).
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
