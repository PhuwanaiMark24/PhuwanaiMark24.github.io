# 02: ADR-0004: 3D stack, scroll model, routes, fallback

**Phase:** 0

**What to build:** Write `docs/adr/0004-3d-house.md`: R3F + drei + GSAP, baked glTF from Blender, scroll drives a camera path (ScrollTrigger like v2, not drei ScrollControls, with the reason), routes (`/house` hidden, then `/`; v2 at `/story`; ending at `/details`), fallbacks, the TV iframe, Blender connector use. Options considered and why rejected. No Route Handler or middleware.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 01 (done)

**Status:** done (the Owner read ADR-0004 and accepted it on 2026-12-15, told to Claude in chat)

- [x] Lists the packages that will need the Owner's approval. (ADR section "แพ็กเกจที่ต้องให้ Owner อนุมัติและติดตั้งเอง")
- [x] States how this fits ADR-0002 and ADR-0003. (ADR section "ผลที่ตามมา")
- [x] Consequences list what changes in CLAUDE.md. (ADR section "ผลที่ตามมา", the CLAUDE.md line)
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets). (not needed: docs-only ticket)
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
