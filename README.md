# Phuwanai Mark — Portfolio

Live: **https://phuwanai-mark24-github-io.vercel.app**

My personal portfolio. You scroll through a small room, one scene at a time: the desk, a notebook, a bookshelf, a corkboard, a window that goes from sunset to night, and a lamp that lights up the contact letter. If you would rather skip the story, `/details` has the same content as a normal page.

I am a first-year Computer Engineering and Digital Technology (CEDT) student at Chulalongkorn University, applying for frontend and full-stack internships. The site is my own project, and I use it to show how I work with AI coding agents. I write the brief and the rules first, cut the work into small tickets, and read every diff before I commit it.

## Versions

Each version is tagged, and the older ones stay in the history.

| Tag | What it is |
|---|---|
| `v1.0.0` | A static one-page portfolio (Hero, About, Projects, Contact) on GitHub Pages. Kept on the `v1` branch. |
| `v1.1.0` | Moved to Vercel. The contact form now has a real backend, and there is a privacy page. |
| `v2.0.0` | **Current.** The "Room story": a scroll story in seven scenes, plus the plain `/details` page. |

**Planned.** An owner `/admin` page, then v3: the same idea as a 3D room, built with Blender and WebGL, with a guestbook for visitors. Neither is started. Plans live in the project notes, not in this repo yet.

## What is in v2

- **Seven scenes** from a wooden door to a lamp. Scene 1 zooms into the laptop and turns the room black and white to show three projects. Scene 3 has photo frames, a book and a game controller that opens a short picture story. Scene 4 has a note on a corkboard and a hackathon certificate. Scene 5 changes the sky while a timeline plays.
- **`/details`**, a static page with the same words and links, for screen readers, no-JavaScript visitors and anyone in a hurry. Reached by the "skip the tour" link or by pushing past the end of the last scene.
- **Reduced motion is respected.** With `prefers-reduced-motion` the scenes show still pictures, nothing locks the scroll, and all text is still there.
- **A contact form** (the letter in scene 6, and on `/details`). A Server Action checks the input with Zod, saves the message to Postgres, and emails me through Resend. Spam is handled by a honeypot field and a limit of 3 sends per hour per IP.
- **Privacy.** The form stores a name, an email, a message and the visitor's consent. IPs are kept only as a salted hash, for about an hour, to count sends. Messages are deleted after 12 months. `/privacy` explains this in full.

The room pictures were made with AI (Gemini) and edited by me. The certificate photo has the other people's signatures blurred.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, GSAP with ScrollTrigger, Zod, Drizzle ORM on Supabase Postgres, Resend, Vitest with Testing Library. Hosted on Vercel.

## How it was built

1. **Brief and design rules first.** [`BRIEF.md`](BRIEF.md) says what the site is for. [`DESIGN.md`](DESIGN.md) and [`docs/v2/DESIGN-v2.md`](docs/v2/DESIGN-v2.md) set the tokens and the few exceptions the story layer is allowed.
2. **Shared words and decisions.** [`GLOSSARY.md`](GLOSSARY.md) and the ADRs in [`docs/adr/`](docs/adr/) (static export, the move to Vercel, admin login).
3. **A spec, then small tickets.** One folder per version in [`.scratch/`](.scratch/) (13 tickets for v1, 9 for v1.1, 28 for v2).
4. **One ticket at a time with Claude Code.** Tests first, then the code, then a review. Claude Code does not commit or install packages on its own, so I read each diff and commit it myself.
5. **A written release checklist** for the things only a person can check, such as how a scene feels on a phone: [`docs/RELEASE-v2.md`](docs/RELEASE-v2.md).

Workflow skills come from [Matt Pocock's skills](https://github.com/mattpocock/skills): `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement`, `/code-review`.

Not everything was easy. Some of the bugs that cost the most time (a button that could not be clicked because of a stacking context, a scroll lock that stayed on after the back button, effects running twice in Strict Mode) are written up in the v2 course notes in `docs/course/`.

## Project structure

```
app/(story)/       the home page, the Room story
app/details/       the plain version of the same content
app/privacy/       privacy page
app/styleguide/    every token and base component (not linked, noindex)
components/story/  scenes 0 to 6, dialogs, scroll lock, motion helpers
components/ui/     base components made only from tokens
content/           all site text (story.ts is the main one), projects, privacy
lib/               contact form: Server Action, Zod schema, database, email
drizzle/           SQL migrations (committed)
__tests__/         Vitest tests, about 490 cases in 45 files
scripts/           checks that run in CI and by hand
docs/              ADRs, v2 notes, release checklist, the courses
.scratch/          specs and tickets, one folder per version
```

Every number that moves a scene (zoom levels, camera stops, typing speed) is a pure function in `components/story/motion.ts`. That makes it testable without a browser.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values; never commit this file
npm run dev
```

The site runs without the database values, but the contact form will fail until `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `IP_HASH_SALT` are set. They are server-only and must never start with `NEXT_PUBLIC_`.

```bash
npm test                              # all tests, once
npm run lint
npm run build
bash scripts/check-no-todo.sh         # after a build: fails if a [[TODO placeholder is in the output
bash scripts/check-output.sh          # after a build: starts the site and checks its pages
bash scripts/check-output.sh <url>    # same, for a running site such as a Vercel Preview
node scripts/check-browser.mjs <url>  # drives the story in a real Chrome or Edge and fails on any console error
```

Database changes: `drizzle-kit generate` writes the SQL into `drizzle/`, and I run `drizzle-kit migrate` myself, on the dev database first and then production, using `MIGRATION_DATABASE_URL`. I never use `drizzle-kit push`.

## Deploy and CI

Vercel deploys through its Git integration. A push to `main` goes to Production, and every pull request gets a Preview. Two Supabase projects keep test messages away from real ones: `portfolio-dev` for local work and Previews, `portfolio-prod` for Production.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, tests and build on every push and PR. On `main` and on PRs into `main` it also fails the build if a `[[TODO` placeholder reached the output. On `main` it starts the built site and checks the pages.

**One gap, so you do not assume otherwise:** Vercel Deployment Checks are not set up. Production goes live right after a merge, without waiting for CI. Until I turn that on, the gate is that CI on the pull request has to be green before I merge.

`https://phuwanaimark24.github.io` now only serves a redirect page to the Vercel site, so old links to it keep working.

Why things are the way they are: [`docs/adr/`](docs/adr/).

## Performance

v1 scored 100 in all four Lighthouse categories on mobile when it was a static page. v2 has a lot more images and motion, and I have not measured it again yet. I would rather say that than copy the old number.

## Contact

phuwanaimark.work@gmail.com · [github.com/PhuwanaiMark24](https://github.com/PhuwanaiMark24)
