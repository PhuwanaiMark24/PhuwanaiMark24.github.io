# 23: Scene 3: shelf frames gallery, book spotlight, CEDT logo

**What to build:** On the scene 3 shelf the three picture frames on the top row open a photo gallery (`PhotoGalleryDialog`). The READING card opens a book dialog (`BookDialog`). The black frame in the middle shows the CEDT logo. All of it is also on `/skip`.

Spec: Owner's request of 10 Dec 2026. Design: `docs/v2/DESIGN-v2.md`. Follows ticket 17.

**Status:** done locally (10 Dec 2026), waiting for the Owner to review the diff. Nothing pushed.

## What was built

- [x] `shelfFrames`, `shelfLogo`, `book` in `content/story.ts` (words, alt text, places as % of room-shelf.webp). Photos in `public/story/frames/`, cover in `public/story/book-mountain-is-you.webp`; every file <= 300 KB and its width/height is checked by `__tests__/shelf-assets.test.ts`.
- [x] Frame buttons: real `<button>`s with `aria-label` "Open photos: ...", inside the photo's layer (so they stay on the frame while the camera moves), at least 48px (`min-w-12 min-h-12`), icon (lucide `Images`) and a breathing ring (GSAP opacity; still with reduced motion).
- [x] Timeline: after the PLAYING card the camera backs out to the whole shelf (`shelf.toOverview`), then the frame buttons and the hint "Tap a frame" appear with `autoAlpha` (hidden buttons cannot be focused or clicked). The chapter card now also goes with `autoAlpha` so it cannot catch clicks meant for frame 1.
- [x] **Track height: 400vh -> 500vh** (`--spacing-shelf-scroll`). Every old `at`/`duration` was multiplied by 0.75, so the old part has the same scroll distances. New part: 0.75 to 1 (100vh of scroll).
- [x] Narrow screens: the photo is wider than the screen, so from the end of `toOverview` the camera pans along the row of frames at scale 1 (`shelfFramesPan`, never shows an edge). On a wide screen there is nothing to pan.
- [x] Reduced motion: no GSAP. The whole shelf is shown in its own shape, as wide as the screen (not cropped, so all three frame buttons are on screen also on a phone), the hint is a line under the photo, rings are still.
- [x] `PhotoGalleryDialog`: native `<dialog>` via `useModalDialog`; prev/next buttons (disabled at the ends), arrow keys, dots, "1 / 3" counter, swipe (`gallery.swipePx`), polite live region "Photo 2 of 3. caption", next photo preloaded. Slide + fade with `gsap.set` + `gsap.to` in a context; pressing quickly reverts the old move and puts the old photo in its end place first.
- [x] `BookDialog`: cover (<= 240px, token `--spacing-book-cover-w`) slides in from the right, turns a little and rests at `tilt-right-md`; the four lines follow. Only title, author, subtitle and "Currently reading".
- [x] `/skip`: frames (title, intro, photos with alt, caption, `loading="lazy"`), the book, and the CEDT logo, all from `content/story.ts`.

## Change of 10 Dec (second request)

- [x] `frame-school-2.webp` and `frame-build-3.webp` replaced by the unblurred originals (everyone in them agreed). No alt text said "blurred".
- [x] CEDT logo (`frame-cedt.webp`, 2088x784) on the white paper of the middle black frame: `shelfLogo.spot` = left 37.81, top 43.39, width 9.92, height 18.54 (% of 2560x1429). A `bg-void` plate (the closest token to the file's near-black background) with the image `object-contain`, in the photo's layer. Not a button. Same with reduced motion.
- [x] Gallery backdrop: the dark box around the photo is gone; the viewer is the panel's own `bg-paper`. Each photo keeps its shape (`max-h-full max-w-full`) with a thin `border-ink/20`, so white photos (chula-1) show their edge. `BookDialog` had no dark box.

## Change of 10 Dec (third request)

- [x] New `frame-cedt.webp` (554x554, yellow on white): no dark plate; white backing (`bg-on-accent`), `object-contain`; alt "CEDT, Computer Engineering and Digital Technology".

## Known limits

- On a phone (portrait) the three frames are 1000px apart in the photo, so they come into view one after another while the camera pans; at the very end only the last frame is on screen. In the middle of the pan the others are reachable.
- At 1280x650 the gallery dialog is a little taller than the screen (title + 70vh picture + controls), so the dialog itself scrolls a bit.
- Checked by hand in Chrome headless on a Turbopack build in a separate worktree (the main folder was not built): 1920x1080, 1280x650, 820x1180, 390x844, 390x667, motion and reduced motion. The photo-swipe is only unit-tested (no touch device).
