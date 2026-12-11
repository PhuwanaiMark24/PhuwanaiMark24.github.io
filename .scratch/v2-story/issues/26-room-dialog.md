# 26: Scene 1: project room details dialog

**What to build:** A room in the black and white world that has no outside link (AI Hackathon, CEDT Capstone) opens a details dialog when pressed. Portfolio keeps its link.

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff. Nothing pushed.

## What was built

- [x] `RoomDialog` (native `<dialog>` with `useModalDialog`): name, colour picture (thin `border-ink/20`, capped by `--spacing-room-photo-h` 40vh), long text, `bg-paper` panel on a transparent dialog (no dark box). The dialog scrolls if the content is taller than the window. Close button (lucide `X`) is first in the DOM; Esc and a click on the padding close it; the browser gives focus back to the pressed room.
- [x] Long text: the `long` of the matching entry in `timeline` (`content/story.ts`), the same copy as `/skip` and the scene 5 dialog, found by the new `timelineTitle` on each `storyProjects` item (Portfolio uses "Website (this portfolio)", Capstone "CEDT Solution Capstone"). All three projects have one, so no fallback is used (a missing one would fall back to the one line). `/skip` already shows all three long texts.
- [x] `codeUrls` in `content/projects.ts` (empty, keyed by room title; no `[[TODO]]`, `check-no-todo.sh` passes). `storyRooms` carries `codeUrl`. When set, the dialog shows "View code on GitHub" (`target="_blank"`, `rel="noopener noreferrer"`, lucide `ExternalLink`); when empty nothing is shown. No address was invented. It is a map, not a field on `Project`, because the two rooms are not entries of `projects.ts`.
- [x] Touch: mouse press opens at once; on a window that cannot hover the first tap gives the colour back ("Tap again to open"), the second opens. A room with a link works as before.
- [x] Label: `roomLabel(room, "details")` = "AI Hackathon, open details"; `aria-describedby` is the one line. The old `aria-pressed` colour toggle on button rooms is gone.
- [x] Motion: `roomDialog` in `motion.ts` (rise 16 px, 0.4 s). `gsap.set` then `gsap.to` (autoAlpha, y) in a context, reverted on close. `autoAlpha` hides the close button from the browser when the dialog opens, so the tween's `onStart` gives it the focus. Reduced motion: no tween, the browser focuses the close button.
- [x] Tests: `room-dialog.test.tsx` (open, close, Esc, padding click, link only with a made-up `codeUrl`, touch two taps, tween, reduced motion, text equals the content) and `room-dialog-cleanup.test.tsx` (real GSAP, Strict Mode, leaving while open).

## Measured (Chrome headless)

1280x650, 390x844 and 390x667: the dialog is inside the window, no horizontal overflow, page not wider than the window. Dialog 656 px wide at 1280x650 (paper 514 px high, inside the 650 px window), 390 px wide on a phone (paper 592 px at most, inside 667 px); focus starts on Close and returns to the pressed room after Esc.

## Update (10 Dec 2026)

- `codeUrls` now has the two public GitHub addresses the Owner gave (AI Hackathon, CEDT Capstone). Both dialogs end with the same link row (min height 48 px, `aria-label`, new tab). `/skip` shows the same links.
- The AI Hackathon long text lost a colon earlier and read badly. It now says "My part was to collect the data, study routing algorithms and choose how to adapt them, then brief AI to write the code."
- On a 360 px phone the swipe row now starts 8 px from the edge (`pl-2`), so the card clears the current chapter tab.

## Known limits

- Portfolio has a link, so it has no dialog (its long text is still on `/skip` and in scene 5).
