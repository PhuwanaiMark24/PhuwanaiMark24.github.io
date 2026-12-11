# 22: Scene 4: "View original certificate" button and dialog

**What to build:** A button on the scene 4 story card opens a native `<dialog>` (`showModal`) with the photo of the real certificate (`public/story/certificate.webp`, 1490x832, other people's signatures blurred). The same link is on `/skip`.

Spec: v2 round 2 (`../spec-round2.md`). Design: `docs/v2/DESIGN-v2.md`. Follows ticket 19.

**Blocked by:** 19

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff

- [x] Reuses the scene 5 dialog way of working: the open/close and scroll-lock code moved from `EntryDialog` into `useModalDialog`, used by both dialogs. No new dialog system.
- [x] Image through `next/image` with `unoptimized`; alt, button label and dialog label are in `content/story.ts` (`certificateImage`).
- [x] Keyboard: the button is a real `<button>`; Esc closes; focus returns to the button; the page scroll lock is given back exactly as it was.
- [x] The story card is hidden with `autoAlpha` (visibility) until it appears, so Tab cannot reach the button while it is invisible.
- [x] `/skip`: a link to `/story/certificate.webp` in "How I work".
- [x] Only the blurred file is in the repo. The unblurred original is not, and must not be added.
- [x] Tests (`scene-four.test.tsx`, `skip.test.tsx`) and `scripts/check-browser.mjs` (opens with Enter, Esc, focus, scroll lock; dev and build).
