# 09: Scene 1: zoom into the laptop, three Polaroids

**What to build:** Continue scene 1: zoom into the laptop screen; three Polaroids (Portfolio, AI Hackathon, CEDT Capstone) fly in with stagger, texts from `v2-content-draft.md` §2. Polaroids are plain text content in the DOM, not baked into an image.

**Update (9 Dec, Owner's decision):** the Polaroid pictures moved into this round, replacing the blank paper frame: `public/story/projects/` holds `portfolio.webp`, `ai-route-optimization-2026.webp` and `capstone.webp` (about 219 KB together). The Capstone screenshot shows demo data only (checked by eye). Still round 3: the black-and-white world (S1D) and clicking a Polaroid (it must then become a keyboard-usable button or link, see `docs/v2/v2-decisions-2026-12-08.md`).

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Three Polaroids with exact titles and short lines.
- [ ] Each Polaroid shows its picture (`image` in `storyProjects`: src, alt written from the picture, true width and height), cropped to the tall frame with a standard `object-*` position; the title and line stay as text under it.
- [ ] Text is real DOM text, readable by screen readers.
- [ ] Stagger entrance cleaned up on unmount.
- [ ] Reduced motion: all three visible, still.
- [ ] Seam C test: the three titles are present.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
