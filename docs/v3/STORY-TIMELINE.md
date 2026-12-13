# v3 story timeline: how a Visitor moves through the house

Status: **draft for the Owner to approve** (2026-12-13). Nothing here is built yet. This file says *what happens and in what order*. `ROADMAP.md` says *when* and `.scratch/v3-room/issues/` says *how*. Site copy is not written here: every text comes from `content/story.ts` (the keys are named below) or stays a `[[TODO: ...]]` until the Owner writes it.

## The idea in one paragraph

v2 is a path: you scroll and the story walks you through one room. v3 is a place: you stand in a 3D house and look around yourself. v2 does not disappear. It lives on a TV in the house, so a Visitor who wants the guided story can watch it there, and anyone can still open it full screen at `/story`. v3.0 is one room (the work room). The other rooms and the guestbook come later (v3.1 and up).

## Beats of v3.0

| # | Beat | What the Visitor sees and does | Words and data come from | Built in |
|---|---|---|---|---|
| S0 | Loading | A black screen with the first quote while the room downloads. A thin progress line. | `loaderQuote` | Phase C |
| S1 | The door | A button "Open the door". Nothing moves and no sound plays before it is pressed. After the press the camera steps into the room (the same beat as v2 scene 0). | `openDoorLabel`, `doorCaption` | Phase C |
| S2 | First look | The room in morning light. The camera settles. The Visitor can look around by dragging, by touch, or by the arrow keys, inside limited angles. A small hint tells them they can look around. | the hint text is `[[TODO: owner writes]]` | Phase C |
| S3 | Explore | Seven things glow softly when hovered or focused: laptop, notebook, shelf, board, window, TV, lamp. Pressing one flies the camera to it and opens a short card (see the table below). Close the card and the camera goes back. | see below | Phase C and D |
| S4 | The day passes | Each *new* hotspot a Visitor opens moves the light one step: morning, sunset, dusk, night. Three steps at most, the same three times of day as v2 scene 5. The window shows the sky for that time. | `timePhases`, `skyImages` | Phase C |
| S5 | Night and the lamp | The lamp only works once it is night. Pressing it turns it on (the lamp-lit version of the room) and opens the contact letter with the existing contact form. | `storyContact`, `letterForm`, `lib/contact-action.ts` | Phase C and E |
| S6 | The TV | Pressing the TV zooms the camera to the screen. The screen plays the v2 story (`/story`). A visible Exit button and the Esc key bring the camera back. On a phone the TV opens `/story` full screen instead. | v2 itself | Phase D |
| S7 | The plain way out | A link to `/details` is on screen the whole time. It is the same content as a normal page. | `backToStory`, `/details` | Phase D |

**Rule for S4** is a proposal (one step per new hotspot, three steps). The Owner can change it in `DESIGN-v3.md`. The point is that the day passing is *caused by exploring*, and that the lamp ending echoes v2.

### What each hotspot opens in v3.0

The rich dialogs of v2 (photo gallery, certificate, the picture story) stay inside the TV. In v3.0 a hotspot opens **one short card** made from the same content, so v3.0 stays small. Each card also has a link "Read more" that opens the matching part of `/details`.

| Hotspot | Card shows | Content key |
|---|---|---|
| Laptop | the three projects, each with its code link | `storyProjects`, `codeUrls` |
| Notebook | the four beliefs (the Owner's handwriting images) | `beliefs` |
| Shelf | the two "into" cards | `intoCards` |
| Board | how I work, and the hackathon certificate text | `howIWorkCard`, `certificate` |
| Window | the timeline "Where I've been" | `timeline` |
| TV | no card, goes to S6 | none |
| Lamp | the contact letter (after night only) | `storyContact` |

Hard rules that still apply to every word and picture: no colons in site text, no real game names, no pipe characters, never a rank for the Hackathon (Honorable Mention only), the certificate photo keeps other people's signatures blurred.

## Always true, in every beat

- **Reduced motion, no WebGL, or a weak device:** the Visitor gets v2 (`/story`) or `/details`. Content is never only in 3D.
- **Every hotspot is also a real button** in the page (a list that screen readers and the Tab key can reach), not only a shape in the canvas.
- **No sound** until a Visitor presses something. v3.0 has no sound file.
- **Mobile** gets the same room with lower quality (smaller textures, lower pixel ratio, no extra effects).

## After v3.0 (planned, not ticketed yet)

| Version | Idea |
|---|---|
| v3.1 | More rooms until it is a house. Which rooms and what each holds is a decision for later. |
| v3.2 | Guestbook: a Visitor signs in, writes a short note, the Owner approves it in `/admin`, and it appears as a Post-it on the corkboard in the room. Needs its own ADR first (the login must not break ADR-0003). |
