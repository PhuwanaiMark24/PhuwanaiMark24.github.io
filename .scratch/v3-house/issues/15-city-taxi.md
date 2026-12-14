# 15: City and taxi

**Phase:** B

**What to build:** Dress the street and a few blocks with a CC0 city kit, a low-poly taxi with no real brand, late afternoon look. Only what the camera sees. The mailbox gets the name plate as a separate object (text is drawn by the web, not baked). Blender work: Claude runs it through the Blender connector while the Owner watches, or the Owner does it with Claude's guide. Save a numbered `.blend` copy first. `.blend` stays outside the repo. Repeatable steps become scripts in `tools/blender/`. Assets: CC0 only unless the Owner approves another licence; record each one for `/credits`. No real brands or logos.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 14

**Status:** ready-for-human

- [ ] Licences recorded.
- [ ] Nothing outside the camera's view is detailed.
- [ ] Polygon count recorded.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
