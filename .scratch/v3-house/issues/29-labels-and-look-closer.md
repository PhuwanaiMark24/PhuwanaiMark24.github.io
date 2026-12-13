# 29: Labels and Look closer cards

**Phase:** C

**What to build:** At each stop the 3D labels fade in (like Maxime). Objects with detail have a Look closer button in the HUD (real HTML) that opens a native `<dialog>` card with text from `content/`. Esc closes, focus returns. Until ticket 23 delivers the real house, build against simple boxes made in code. Spec `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 28

**Status:** needs-triage

- [ ] Every label also exists as HTML.
- [ ] Card text equals the content source (test).
- [ ] Tab reaches every Look closer button.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
