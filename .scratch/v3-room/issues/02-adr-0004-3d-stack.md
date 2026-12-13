# 02: ADR-0004: the 3D stack, routes and fallback

**Phase:** 0

**What to build:** Write `docs/adr/0004-3d-room.md`. Cover: React Three Fiber with drei and GSAP, glTF (`.glb`) from Blender with baked lighting, v2 shown on a TV by an iframe of `/story`, the route plan (`/room` hidden first, then `/` becomes the room and v2 moves to `/story`), the fallback rules, and why. List what it changes in CLAUDE.md. It must not break ADR-0003 or add a Route Handler.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Options considered are listed (for example Spline, plain Three.js, video of the room) with the reason each was not chosen.
- [ ] Consequences name the packages that will need the Owner's approval.
- [ ] States clearly that nothing in v3.0 needs a Route Handler or middleware.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
