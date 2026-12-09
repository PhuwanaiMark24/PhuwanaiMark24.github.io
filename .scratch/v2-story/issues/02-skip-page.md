# 02: Skip the tour page (`/skip`)

**What to build:** A Visitor can open `/skip` and read every round-1 item as a still page: three project cards (Portfolio, AI Hackathon, CEDT Capstone, texts from `v2-content-draft.md` §2), the "Where I've been" timeline with the three long texts (§4), and the Contact form (existing v1.1 `ContactForm` + links, §5). Uses v1 tokens and `components/ui/` only, with `Navbar` (links match the sections that exist here) and `Footer`. Round-1 content only; the old About is not used. Static and indexable.

Copy comes only from `v2-content-draft.md`. Do not state a Hackathon rank.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 01 (only for folder layout; no story code is used)

**Status:** ready-for-agent

- [ ] `/skip` renders one level-1 heading and a heading per section.
- [ ] Hackathon text states exactly: 264 teams, 30 finalists, Honorable Mention, no rank.
- [ ] Contact form works as in v1.1 (existing cases still pass through this page).
- [ ] `Navbar` links all resolve to sections on this page.
- [ ] Indexable and static in the build output; no `[[TODO`.
- [ ] No import from `components/story/`.
- [ ] Seam A test renders `/skip`'s page component.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
