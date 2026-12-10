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
- `/skip` page: the same content as plain HTML, no motion.
- Reduced motion shows still pictures. All dialogs are native `<dialog>`.
- Chapter tabs on the right edge.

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
- [ ] `public/resume.pdf` is the current resume and matches the site.
- [ ] Preview on a real phone: scene 1 black and white world, scene 2 handwriting, scene 3 frames, book and stained glass story, scene 4 certificate. Send the contact form once.
- [ ] CI is green on the PR.
- [ ] Read the whole branch diff (`git diff main...v2-round2`).
- [ ] Remove leftover worktrees: `git worktree remove ../portfolio-wt` and `git worktree remove ../portfolio-wt2` (add `--force` if needed), then `git worktree prune`.

## 3. After the merge

- [ ] Production URL: submit the real contact form once and check the email arrives.
- [ ] Share the link in a chat and check the preview card (the site has no Open Graph image yet, so expect a plain card).
- [ ] GitHub Pages still redirects to the Vercel URL.

## 4. Things only a human can check (from the cleanup round)

- Door seams: scene 0 at 390 px wide, no thin line at about x = 30 and x = 362.
- Polaroids at 1920x1080 and 820x1180: no overlap, and tab 05 does not cover the third card.
- Dialogs on short screens (650 and 667 px high): gallery, book, room and certificate fit, scroll inside, and the close button stays visible. Focus returns to the opener after closing (the browser does this).
- Shelf overview on a phone held upright (390x844, 390x667) and a tablet (820x1180): the frames and the controller can be reached. On a phone only one frame is on screen at a time (the camera pans), see `__tests__/shelf-portrait.test.ts`.
- Project room cards on a phone: the chapter tabs do not cover the next card (390 px wide; on a 360 px phone the card may still end about 6 px under the current tab).
- Scene 1 is 800vh. It rests about 100vh after the Polaroids come in, on purpose, so they can be read. Shortening it needs a decision, because the camera walk is defined as shares of the same track.
- Add an Open Graph image and `robots` metadata if wanted (not done). `/styleguide` is already `noindex`.
