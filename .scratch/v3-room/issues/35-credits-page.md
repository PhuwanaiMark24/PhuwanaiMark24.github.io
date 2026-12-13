# 35: /credits page

**Phase:** E

**What to build:** A static, indexable `/credits` page: room pictures made with AI (Gemini) and edited by the Owner, any third-party model with its licence and link, fonts and their licences, and 3D libraries. Link it from the room UI and `/details`. Text is written by the Owner.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 19

**Status:** needs-triage

- [ ] Every non-Owner asset is listed with a licence.
- [ ] The page uses v1 components and tokens.
- [ ] `check-output.sh` knows the page.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
