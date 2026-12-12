# Phuwanai Mark — Portfolio

Live: **https://phuwanai-mark24-github-io.vercel.app**

A single-page portfolio built with Next.js (App Router), TypeScript and Tailwind CSS v4, deployed to Vercel.

The site is also a record of how I work with AI coding agents: I write the brief and design rules first, break the work into small tickets, and review every diff before it ships.

## How it was built

1. **Brief and design rules first** — [`BRIEF.md`](BRIEF.md) (what and for whom) and [`DESIGN.md`](DESIGN.md) (tokens and hard rules).
2. **Shared vocabulary and decisions** — [`GLOSSARY.md`](GLOSSARY.md) and [`docs/adr/`](docs/adr/).
3. **Spec → 13 small tickets** — [`.scratch/portfolio-v1/`](.scratch/portfolio-v1/).
4. **One ticket at a time with Claude Code** — test first (Vitest + Testing Library), then code review, then I read the diff and commit.
5. **CI/CD** — every push and PR runs lint, tests and build. On `main`, CI also starts the built site and checks its pages (no placeholders, resume present, noindex on the styleguide). Vercel deploys `main` to Production only after those checks pass, and every PR gets a Preview.

Workflow skills: [Matt Pocock's skills](https://github.com/mattpocock/skills) (`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` → `/code-review`).

## Design system

- Every color, size, spacing and radius comes from a token in `app/globals.css` (`@theme`). Tailwind's defaults are reset, so values outside the tokens are not generated.
- `/styleguide` (unlinked, `noindex`) shows every token and base component.
- Lighthouse (mobile): Performance 100 · Accessibility 100 · Best Practices 100 · SEO 100.

## Project structure

```
app/            layout, page, globals.css (tokens), styleguide/
components/ui/  Button, Card, Tag, Navbar, Section, Container, GithubIcon
components/     Hero, About, Projects, Contact, Footer
content/        site and project data (add projects here only)
__tests__/      Vitest + Testing Library
```

## Scripts

```bash
npm run dev     # local dev server
npm test        # run tests once
npm run lint
npm run build   # production build into .next/
bash scripts/check-output.sh        # after a build: start the site and check its pages
bash scripts/check-output.sh <url>  # check a running site, e.g. a Vercel Preview
```

## Deploy

Hosting is Vercel through its Git integration ([ADR-0002](docs/adr/0002-move-to-vercel.md)). Push to `main` → Production. Open a PR → Preview. GitHub Actions (`.github/workflows/ci.yml`) is the quality gate.

One-time setup (Owner, in the Vercel dashboard):

1. **Add New… → Project**, import this GitHub repo. Framework preset: Next.js. Leave the build command and output directory at their defaults. Deploy.
2. **Settings → Environments → Production**: make sure automatic aliasing for Production is on (needed for step 3).
3. **Settings → Build and Deployment → Deployment Checks → Add Checks**: choose **GitHub** and select the `check` job from the CI workflow. Production deploys are then built but not made live until that job passes. To release one anyway: **Force Promote** on the deployment page.
4. Write the Production URL (`<project>.vercel.app`) into `BRIEF.md` §8.
5. Check that the step-3 hold also covers the `*.vercel.app` Production URL (Vercel's docs only mention custom domains): push a commit to `main` and confirm the URL keeps the old version until the CI `check` job turns green. If it doesn't, use the fallback below.

Fallback: on GitHub, **Settings → Branches → Add branch ruleset** for `main`: require a pull request and require the status check `check` to pass. Then nothing reaches `main` (and Production) without green CI.

GitHub Pages (`https://phuwanaimark24.github.io`) only serves a redirect. On every push to `main`, after the `check` job passes, the `deploy-redirect` job publishes `pages-redirect/index.html` as both `index.html` and `404.html`. Any old URL, such as `/resume.pdf` or `/#projects`, opens the same place on Vercel. Without JavaScript it opens the Vercel home page.

After the first redirect deploy (Owner):

1. Open `https://phuwanaimark24.github.io/resume.pdf` and `https://phuwanaimark24.github.io/#projects` and check they land on the same place on Vercel.
2. Update the site URL in the Resume (`public/resume.pdf`) and on the GitHub profile.

## Roadmap

- **v1** — this static site ✅
- **v1.1** — contact form with a small backend (Next.js Server Action, Postgres) and a move to Vercel ✅
- **v2** — an interactive, scroll-driven "Look closer" version with an owner admin ✅
- **v3** — a 3D room with a guestbook
