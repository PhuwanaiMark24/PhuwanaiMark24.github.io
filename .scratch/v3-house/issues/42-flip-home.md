# 42: Make / the house and update 'v3 is planned' sentences

**Phase:** E

**What to build:** `/` shows the house; tier `none` gets `/story`. `/house` redirects to `/`. Update metadata and share image if the Owner wants. Rewrite the 'v3 is planned' sentences in `content/story.ts` (the Owner approves). Update `check-output.sh` and `check-browser.mjs`.

Plan: `docs/v3/README.md` (rules), `docs/v3/STORY-TIMELINE.md`, `docs/v3/TECH-PLAN.md`, `docs/v3/ROADMAP.md`.

**Blocked by:** 36, 37, 40

**Status:** needs-triage

- [ ] Old links (`/#...`, `/skip`) still work.
- [ ] Browser script passes on `/` and `/story`.
- [ ] No sentence promises a guestbook.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (not needed for docs-only or Blender-only tickets).
- [ ] Explanation (in Thai) of each new or changed component or script, its props or inputs, and the idea it uses.
