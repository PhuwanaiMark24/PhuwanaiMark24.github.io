# 25: Scene 1: black and white project world with three rooms

**What to build:** After the gate (ticket 24), three project rooms (Portfolio, AI Hackathon, CEDT Capstone) appear as paper cards with a gray picture. Pointing at one, tabbing to it or tapping it gives its colour back. A "back to the desk" button scrolls to the zoom into the laptop.

Spec: Owner's request of 10 Dec 2026. Design: `docs/v2/DESIGN-v2.md` (E5). Follows ticket 24.

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff. Nothing pushed.

## What was built

- [x] `ProjectRooms` (group, back button, which room is tapped) and `ProjectRoom` (one card). Words and pictures come from `storyProjects` in `content/story.ts`; `storyRooms` adds a link only when `content/projects.ts` has one (only Portfolio: its demo link). Others are `<button>`s. Pictures were looked at first: no email, token or unblurred stranger.
- [x] Gray by CSS utilities `room-gray` / `room-color` (token `--grayscale-full`) and `transition-tint` (filter only). They sit on the picture only, so the text stays ink on paper. Colour comes by `group-hover`, `group-focus-visible` and by state after a tap.
- [x] Touch: when the window cannot hover, the first tap on a link only colours the room and shows "Tap again to open"; the second tap opens it (new tab). A room without a link is a button with `aria-pressed`. One room at a time.
- [x] Reveal: the back button and the three room wrappers are hidden by `gsap.set` (`autoAlpha`, `y`) and shown by one scrubbed `gsap.to` with stagger. The layer is `inert` until the first one starts to appear (state `roomsOpen`).
- [x] Layout: three columns from md up; on a narrow screen a swipe row (`snap-x`, room width token `--spacing-room-w` 300px, the next card peeks).
- [x] `aria-label` is the project name (and "open the live site" for a link); the one line is `aria-describedby`; the picture has an empty alt. No ":" in any new text.
- [x] Back to the desk: `deskZoomScrollTop` (from `deskPolaroids.at`, no fixed px); smooth, or `instant` with reduced motion (then to the still screen).
- [x] Tilt: a mouse on a window that can hover tilts the card by at most `roomTilt.max` (4) degrees, with a plain CSS transform and `transition-tilt` (the card is not moved by GSAP; its wrapper is). Off for touch, pen and reduced motion.
- [x] Reduced motion: no tween, rooms still, open and gray; colour still comes on hover, focus and tap.
- [x] `/skip` already lists the same three projects from `storyProjects`; nothing to add.

## Measured (Chrome headless, 1920x1080, 1280x650, 820x1180, 390x844, 390x667)

- No horizontal overflow (`scrollWidth <= clientWidth`) at the three progress values and after leaving; console clean.
- Room hit areas (px, width x height): 1920 605x431; 1280 390x329; 820 235x261; 390 305x280 (all far above 44x44). Back button 48 px high.
- Tab order: back button, Portfolio, AI Hackathon, CEDT Capstone, then on to scene 6. Focus gives `grayscale(0)`. Hidden rooms are `visibility: hidden` and inert until their time.
- Back to the desk lands exactly on the expected scroll position at every size and the filter is `none` there again. With reduced motion it jumps to the still screen.

## Known limits

- With reduced motion the focus colour was not seen in the scripted run (script focus is not `:focus-visible`); with the real Tab key in motion mode it works, and the classes are the same.
- On a phone the chapter tabs sit over the peeking next card.
- A room that is only a button has no action but the colour.
- The two tickets share `SceneOne.tsx`, so they are one code commit.
