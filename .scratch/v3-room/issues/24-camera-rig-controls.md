# 24: Camera rig: drag, touch and keyboard

**Phase:** C

**What to build:** A component that moves the camera inside the limits by mouse drag, touch drag and the arrow keys, with a gentle settle. It stops while a card or the TV is open. Reduced motion does not apply here (it already went to the fallback). Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 23

**Status:** needs-triage

- [ ] Keyboard alone can look around.
- [ ] The camera can never leave the allowed angles.
- [ ] Listeners are removed on cleanup (checked in Strict Mode).
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
