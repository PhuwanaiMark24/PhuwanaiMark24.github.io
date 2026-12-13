# 32: Small effects: coffee steam, mirror steam, TV flicker, door and alarm

**Phase:** C

**What to build:** Shaders or simple animations: steam from the mug, steam fading on the mirror as the beliefs appear, the TV flicker light that shows through the house before chapter 7, the front door opening, the alarm clock shaking. All off on tier `low` except the TV flicker. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 29

**Status:** needs-triage

- [ ] Each effect cleans up on unmount.
- [ ] Off on the low tier.
- [ ] Effect numbers live in pure functions where they are not trivial.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
