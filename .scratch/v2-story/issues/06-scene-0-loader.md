# 06: Scene 0: loader quote, stitch line, Open the door

**What to build:** Scene 0 shows quote 1 only ("Great code won't save you if you can't work with AI.") in Instrument Serif Italic (56px, `paper` on `void`, values in `docs/v2/figma-and-assets.md`), a stitch line that fills as `room-1-morning` preloads, and a real `<button>` "Open the door" (a small bounce, CSS). Nothing plays before the click. Scroll is locked until the button is pressed; after it, scene 1 becomes reachable. Reduced motion: see the checklist below (the image is shown with the quote on a paper card, no button).

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04

**Status:** ready-for-agent

- [ ] Only quote 1 is on screen in scene 0.
- [ ] "Open the door" is a button, keyboard operable.
- [ ] Scroll locked until pressed, and released after (test with the shell).
- [ ] Reduced motion: room image sharp with quote 1 on a paper card, no button, scroll not locked, tabs shown, no tween or timeline created.
- [ ] Normal motion: chapter tabs are not rendered until the door is opened; the skip link is always there.
- [ ] If the image errors, or has not loaded after ~8 seconds, the button appears and scroll unlocks. An image already in the cache (no `onLoad`) is detected with `img.complete`. The scroll lock is always removed on cleanup.
- [ ] Values from Figma S0A are in `docs/v2/figma-and-assets.md`.
- [ ] Image has alt text with no person's name.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
