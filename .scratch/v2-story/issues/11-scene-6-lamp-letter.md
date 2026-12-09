# 11: Scene 6: lamp, light and letter

**What to build:** Scene 6 starts dark (`void`). A real `<button>` with an accessible name ("Turn on the lamp") sits over the lamp. On click, `room-5-lamp` fades in, light blooms from the lamp (E4 gradient allowed here only), and the letter slides in with heading "Let's talk.", the confirmed text, the epigraph ("Don't copy anyone. It always starts with you."), and links: phuwanaimark.work@gmail.com, github.com/PhuwanaiMark24, resume.pdf (tilted tag). No phone number, no LinkedIn. Reduced motion: lamp already on, letter visible.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 03, 04

**Status:** ready-for-agent

- [ ] Lamp is keyboard operable and named.
- [ ] Before click the letter is not reachable by tab (inert/hidden).
- [ ] Links point to the right targets; `resume.pdf` exists in `public/`.
- [ ] Reduced motion shows the lit state.
- [ ] Contrast passes on the letter.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
