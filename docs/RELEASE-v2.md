# v2 release checklist and PR description

Branch `v2-round2` into `main`. No secrets or values belong in this file.

## 1. PR description

**What this adds**

- A scroll story ("Room story") on the home page, scenes 0 to 6:
  0. wake up behind a wooden door
  1. the desk, the laptop zoom, the three Polaroids, then the black and white project world with three project rooms (each opens a dialog)
  2. the handwriting scene
  3. the shelf: photo frames (gallery dialog), the book (dialog), and the controller that opens the stained glass story dialog (11 pictures, captions, click or auto advance, closing quote)
  4. the certificate (photo dialog)
  5. long text dialogs
  6. contact form, resume, links
- `/details` page (was `/skip`; the old link redirects here): the same content as plain HTML, no motion.
- Reduced motion shows still pictures. All dialogs are native `<dialog>`.
- Chapter tabs on the right edge.
- GitHub links in the AI Hackathon and CEDT Capstone room dialogs (and on `/details`).
- Share image and metadata: Open Graph and Twitter card, with a 1200x630 image made at build time (`app/opengraph-image.tsx`). The site address comes from `VERCEL_PROJECT_PRODUCTION_URL`, with `http://localhost:3000` as the fallback.
- The page cannot scroll (and shows no scrollbar) until the wake-up in scene 0 ends. It is released by the end of the wake-up, a fail-safe 2 seconds after it should have ended, reduced motion, a page opened half way down (restored position or a hash), or the skip link. The room keeps the scrollbar gutter, so nothing jumps when it is released.
- A small round hint at the bottom centre ("Keep scrolling to follow the story") after 120 seconds without any action. It is not counted while the tab is hidden, a dialog is open, or the page is at its end.

**Latest commits on top of the cleanup round**

- `feat(story): github links in project rooms`
- `feat(seo): open graph image and metadata`
- `feat(story): lock scrolling until the first scene wakes up`
- `feat(story): idle scroll nudge`
- `fix(story): clear chapter tabs on 360px room cards`
- `feat(story): description and github link for the portfolio project room`: the Portfolio room now opens a details dialog like the other two (picture, description, GitHub link `PhuwanaiMark24.github.io`). It no longer links straight to the live site from the room. `/details` shows all three GitHub links.

**Checked, no change needed**: the gallery, book, room and certificate dialogs set no z-index with GSAP (only the stained glass story dialog does, and its picture layer has its own stack), so no picture layer can cover their buttons.

**Not in this PR**

- Owner admin (planned).
- 3D room and guestbook (v3).

**Not touched**: `lib/`, `drizzle/`, migrations, packages.

**How to test**

1. `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `bash scripts/check-no-todo.sh`.
2. Open the Preview on a real phone (see section 2) and on a laptop.
3. Tab through every dialog (Esc closes, focus returns to the opener).

## 2. Owner checklist before merging

- [ ] Vercel Production env vars set in `portfolio-prod`: `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `IP_HASH_SALT`.
- [ ] Run `drizzle-kit migrate` against prod yourself (this PR adds no new migration, check `drizzle/` is as expected).
- [ ] Vercel: check Settings, Domains of both projects (`phuwanai-mark24-github-io` and `portfolio-v1`) before deleting the duplicate one.
- [ ] The two GitHub repos (`cedt-capstone-frontend`, `AI-Hackathon-Route-Optimization-2026`) are Public and each has a README. Their repo descriptions still show a test team name: edit them on GitHub (the site does not use them).
- [ ] The share image shows the name "Phuwanai Aphichitpongchai" (as you gave it) while the page title uses "Phuwanai Mark". Check that this is what you want.
- [ ] `public/resume.pdf` is the current resume and matches the site.
- [ ] Preview on a real phone: scene 1 black and white world, scene 2 handwriting, scene 3 frames, book and stained glass story, scene 4 certificate. Send the contact form once.
- [ ] CI is green on the PR.
- [ ] Read the whole branch diff (`git diff main...v2-round2`).
- [ ] Remove leftover worktrees: `git worktree remove ../portfolio-wt` and `git worktree remove ../portfolio-wt2` (add `--force` if needed), then `git worktree prune`.

## 3. After the merge

- [ ] Production URL: submit the real contact form once and check the email arrives.
- [ ] Share the link in a chat and check the preview card (it should show the generated image, name and role). Chat apps cache cards, so a fresh link may be needed.
- [ ] GitHub Pages still redirects to the Vercel URL.

## 4. Things only a human can check (from the cleanup round)

- Door seams: scene 0 at 390 px wide, no thin line at about x = 30 and x = 362.
- Polaroids at 1920x1080 and 820x1180: no overlap, and tab 05 does not cover the third card.
- Dialogs on short screens (650 and 667 px high): gallery, book, room and certificate fit, scroll inside, and the close button stays visible. Focus returns to the opener after closing (the browser does this).
- Shelf overview on a phone held upright (390x844, 390x667) and a tablet (820x1180): the frames and the controller can be reached. On a phone only one frame is on screen at a time (the camera pans), see `__tests__/shelf-portrait.test.ts`.
- Project room cards on a phone: the chapter tabs do not cover the next card (390 px and 360 px wide; the 360 px card now ends 2 px before the current tab, see `__tests__/scene-one-bw.test.tsx`).
- Scroll lock: open the site on a laptop with a mouse. Before the door opens and during the wake-up there is no scrollbar and wheel, arrow keys and Space do nothing. When the eyes are fully open the scrollbar shows and scene 1 does not jump. Tab only reaches the skip link and the door button while locked.
- Idle hint: leave the page alone for 2 minutes; the round hint appears at the bottom centre and goes away on any move or key.
- Scene 1 is 800vh. It rests about 100vh after the Polaroids come in, on purpose, so they can be read. Shortening it needs a decision, because the camera walk is defined as shares of the same track.
- `/styleguide` is `noindex`. There is no `robots.txt` on purpose.
- The share image uses the font built into `next/og` (no font file is in the project).
