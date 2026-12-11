# 11: Scene 6: lamp, light and letter

**What to build:** Scene 6 starts dark (`void`). A real `<button>` with an accessible name ("Turn on the lamp") sits over the lamp. On click, `room-5-lamp` fades in, light blooms from the lamp (E4 gradient allowed here only), and the letter appears where the lamp now is, with heading "Let's talk.", the confirmed text, the epigraph ("Don't copy anyone. It always starts with you."), and links: phuwanaimark.work@gmail.com, github.com/PhuwanaiMark24, resume.pdf (tilted tag). No phone number, no LinkedIn. Reduced motion: lamp already on, letter visible.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04

**Status:** done (not committed)

- [x] Lamp is keyboard operable and named.
- [x] Before click the letter is not reachable by tab (inert/hidden).
- [x] Links point to the right targets; `resume.pdf` exists in `public/`.
- [x] Reduced motion shows the lit state.
- [x] Contrast passes on the letter.
- [x] Only story or v1 tokens used; no arbitrary values.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of each new or changed component, its props and the React concept used.

**Rework (Owner, 9 Dec):** after the click the camera pushes in on the lamp (one tween, zoom 1.6, not tied to the scroll), then the letter appears in the middle of the scene, where the lamp now is. It does not slide in from the side. The letter is outside the zoomed layer; it can be reached when it starts to appear.
**Decisions (Owner, 9 Dec):** dark room = night photo + black layer at 90%; one-way lamp; no "back to the door" in round 1; auto-on after about 8 s in view plus a hand-lettered hint; the lamp's `aria-label` says what happens (text in `content/story.ts`).
**Browser check (Edge/CDP):** click, Enter, Space on the lamp; focus goes to the heading when the letter appears; camera push-in and links hit after the zoom; auto-on at about 8.1 s with the focus left alone; letter `inert` and Tab never enters it before the light; at 1280x650, 390x667, 390x844 and with reduced motion.
