# 35: The TV: v2 inside the 3D scene

**Phase:** D

**What to build:** drei HTML with a 3D transform on `tv_screen`. The iframe loads only at chapter 7 and is removed after. Wheel and touch go to the story; Skip and Esc leave; ending the story leaves too. Then the alarm clock rings (chapter 8).

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 34, 28

**Status:** needs-triage

- [ ] No request for `/story` before chapter 7.
- [ ] Scroll inside the TV does not move the camera.
- [ ] Keyboard users can enter and leave.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
