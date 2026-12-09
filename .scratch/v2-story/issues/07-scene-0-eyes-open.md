# 07: Scene 0: eyes-open reveal and subtitle

**What to build:** On "Open the door": blur→sharp on the room image with an eyelid edge opening (GSAP timeline), then a typewriter subtitle "[ a door creaks open ]" in Special Elite. No sound in round 1 (button hidden), but the subtitle still shows. Cleanup the timeline on unmount. Reduced motion: no blur, no eyelid, subtitle shown instantly.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Timeline created only when motion is allowed and killed in cleanup.
- [ ] Subtitle text appears (test: after the open action the text is in the DOM).
- [ ] Reduced motion: still final state, subtitle visible.
- [ ] Mobile: eyelid effect lighter or off.
- [ ] Thai explanation of the timeline and `useEffect` cleanup.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
