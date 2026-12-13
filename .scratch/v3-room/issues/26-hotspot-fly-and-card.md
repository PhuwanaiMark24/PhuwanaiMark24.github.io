# 26: Hotspot press: camera flies and a card opens

**Phase:** C

**What to build:** Pressing a hotspot flies the camera to its stop (GSAP, with context and cleanup) and opens one short card from `components/ui/` using the content keys in STORY-TIMELINE (a native `<dialog>`, focus returns on close). Closing flies the camera back. No new facts: text comes from `content/`. Until ticket 17 delivers the real room, build against a stand-in made of simple boxes made in code. Spec: `docs/v3/STORY-TIMELINE.md`. Rules: `docs/v3/README.md`.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 24, 25

**Status:** needs-triage

- [ ] The card has a 'Read more' link to the matching part of `/details`.
- [ ] Esc closes it and focus goes back to the hotspot.
- [ ] A new test checks that the card text equals the content source.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
