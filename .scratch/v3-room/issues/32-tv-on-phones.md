# 32: TV on phones

**Phase:** D

**What to build:** On touch devices and tier `low` the TV does not embed. Pressing it opens `/story` full screen with a clear way back to the room. This is cut before the TV itself if time is short.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 31, 21

**Status:** needs-triage

- [ ] No iframe is created on a phone.
- [ ] The way back works with the browser Back button.
- [ ] Checked on a real phone, not only a narrow window.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
