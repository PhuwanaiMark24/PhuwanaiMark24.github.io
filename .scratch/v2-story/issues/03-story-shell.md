# 03: Story shell, lazy scenes, reduced motion

**What to build:** The home route `/` renders the story shell: a Client Component that owns scroll position, current chapter and the reduced-motion flag, and lays out scenes 0–6 in order (scenes can be empty stubs). Each scene loads its room image lazily, one scene ahead. Under `prefers-reduced-motion: reduce` no animation starts and each scene shows its final state still (no redirect). The page includes `<noscript>` with a link to `/skip`. A visible "skip the tour →" link is rendered by the shell (styled in ticket 04).

**Install `gsap` at the start of this ticket** (only `gsap`, not `@gsap/react`), after confirming from GSAP's own docs that its license allows use on this portfolio (free, incl. ScrollTrigger). If unclear, stop and ask the Owner. Register ScrollTrigger once; every `useEffect` returns a cleanup that kills its timelines and triggers.

Check `node_modules/next/dist/docs/` for client components and metadata in route groups.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 01, 02 (the `/skip` target exists)

**Status:** ready-for-agent

- [ ] GSAP license reasoning noted in the PR; `gsap` added to dependencies (Owner OK already given for this ticket).
- [ ] Shell exposes current chapter and `reducedMotion` to scenes as props.
- [ ] Reduced motion: no tween or timeline is created; final-state content visible. ScrollTrigger is still used, only to watch the scroll for the current chapter (tabs in ticket 04 need it in every mode).
- [ ] `<noscript>` link to `/skip` present in the server HTML.
- [x] Done: fix the `/privacy` Navbar: once `/` is the story, its default links (`/#about`, `/#projects`, `/#contact`) point to nothing. Pass links to `/skip#built`, `/skip#been` and `/skip#contact` instead (labels Projects / Timeline / Contact, same as `/skip`), and update `__tests__/privacy.test.tsx` (it expects the old `/#...` hrefs) so it checks the new links. Then check no page still uses the default Navbar links and remove the default.
- [ ] Seam C test: matchMedia reduced vs normal, GSAP mocked with `vi.mock`.
- [ ] Image lazy-load behavior covered by a simple test or manual note.
- [ ] Thai explanation: client component, state/refs, `useEffect` cleanup with GSAP.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
