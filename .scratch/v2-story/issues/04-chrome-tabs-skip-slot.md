# 04: Chrome: chapter tabs, skip link, sound slot, progress

**What to build:** Add the chrome around the scenes: Post-it tabs 00–06 inside a `nav` (seven `<button>`s, four colours cycling, active tab offset; Figma: 70×50, right edge, y = 140 + i×62). Click or Enter/Space scrolls to the scene; `aria-current="step"` marks the current chapter. Style the "skip the tour →" link (hand-lettered via Caveat temporarily, white with text shadow, underline on hover). A thin scroll-progress line. **The sound button is not rendered in round 1**: reserve its fixed slot (no layout shift) and keep a `soundOn` state in the shell so the button can be added later.

Tabs 02–04 target the still cards from ticket 05.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] `nav` with exactly seven buttons, correct labels (00–06), keyboard operable, visible focus ring.
- [ ] `aria-current` follows the current scene; clicking a tab scrolls to its scene.
- [ ] "skip the tour →" links to `/skip` and is visible on every scene.
- [ ] No sound button in the DOM.
- [ ] Reduced motion: no tab bounce animation, tabs still work.
- [ ] Seam C tests for tabs and skip link.
- [ ] Thai explanation: props, mapping over an array, `aria-current`.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
