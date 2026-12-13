# 29: v2 embed mode for the TV

**Phase:** D

**What to build:** Decide and implement what the story does when it is shown inside the TV iframe (`/story?embed=1`): where 'skip the tour' and the leave transition go (the parent page, not the iframe), whether the chapter tabs stay, and how the page tells the parent it is ready. Keep the change small and behind the flag. Normal `/story` must behave exactly as before.

Plan: `docs/v3/ROADMAP.md`, `docs/v3/STORY-TIMELINE.md`, rules `docs/v3/README.md`.

**Blocked by:** 28

**Status:** needs-triage

- [ ] Normal `/story` tests are untouched and green.
- [ ] The embed flag changes only what the ticket says.
- [ ] Leaving from inside the TV does not trap the Visitor in the iframe.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally (docs-only and Blender tickets: not needed).
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
