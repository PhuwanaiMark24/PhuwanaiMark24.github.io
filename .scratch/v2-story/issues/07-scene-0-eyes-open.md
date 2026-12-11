# 07: Scene 0: eyes-open reveal and subtitle

**What to build:** On "Open the door": blur→sharp on the room image with an eyelid edge opening (GSAP timeline), then a typewriter subtitle "[ a door creaks open ]" in Special Elite. No sound in round 1 (button hidden), but the subtitle still shows. Cleanup the timeline on unmount. Reduced motion: no blur, no eyelid, subtitle shown instantly.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Timeline created only when motion is allowed and killed in cleanup.
- [ ] Subtitle text appears (test: after the open action the text is in the DOM).
- [ ] Reduced motion: still final state, subtitle visible.
- [ ] Revised wake-up (see spec): lids 40% with 10px blur, sink to 25%, blink, reopen 40%, then open fully with blur to sharp, about 5 seconds, all numbers in `components/story/motion.ts`.
- [ ] Mobile (< 768px) stays blurry but lighter: 5px and 6 steps. The blur changes in steps and `will-change` is set only while it plays.
- [ ] When it ends the filter is cleared and the eyelids are removed; leaving mid-way reverts everything (tested with real GSAP).
- [ ] Thai explanation of the timeline and `useEffect` cleanup.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.

**Review follow-up (9 Dec):** the subtitle "[ a door creaks open ]" is now hidden with reduced motion (there is no door to hear opening); this replaces the earlier decision to show it. The chapter tabs also show when the loader gives up (`released`). The story page starts at the top (`history.scrollRestoration = "manual"`, restored on leave), `html { scrollbar-gutter: stable }` keeps the width the same when the scroll lock ends (so no `ScrollTrigger.refresh()` is needed), and the skip link is a `next/link`.
