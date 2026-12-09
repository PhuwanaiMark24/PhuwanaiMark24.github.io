# 06: Scene 0: loader quote, stitch line, Open the door

**What to build:** Scene 0 shows quote 1 only ("Great code won't save you if you can't work with AI.") in Instrument Serif Italic, a stitch line that fills as `room-1-morning` preloads, and a real `<button>` "Open the door" (a small bounce, CSS). Nothing plays before the click. Scroll is locked until the button is pressed; after it, scene 1 becomes reachable. Reduced motion: no stitch animation (shown filled), and the opened state is shown still with the button hidden.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04

**Status:** ready-for-agent

- [ ] Only quote 1 is on screen in scene 0.
- [ ] "Open the door" is a button, keyboard operable.
- [ ] Scroll locked until pressed, and released after (test with the shell).
- [ ] Reduced motion shows the opened, still state.
- [ ] Image has alt text with no person's name.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
