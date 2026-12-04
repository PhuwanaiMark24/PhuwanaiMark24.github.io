# Phuwanai Mark — Portfolio

Live: **https://phuwanaimark24.github.io**

A single-page portfolio built with Next.js (App Router), TypeScript and Tailwind CSS v4, statically exported and deployed to GitHub Pages.

The site is also a record of how I work with AI coding agents: I write the brief and design rules first, break the work into small tickets, and review every diff before it ships.

## How it was built

1. **Brief and design rules first** — [`BRIEF.md`](BRIEF.md) (what and for whom) and [`DESIGN.md`](DESIGN.md) (tokens and hard rules).
2. **Shared vocabulary and decisions** — [`GLOSSARY.md`](GLOSSARY.md) and [`docs/adr/`](docs/adr/).
3. **Spec → 13 small tickets** — [`.scratch/portfolio-v1/`](.scratch/portfolio-v1/).
4. **One ticket at a time with Claude Code** — test first (Vitest + Testing Library), then code review, then I read the diff and commit.
5. **CI/CD** — every push to `main` runs lint, tests and build, checks the output (no placeholders, resume present, noindex on the styleguide) and deploys to GitHub Pages.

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
npm run build   # static export into out/
```

## Roadmap

- **v1** — this static site ✅
- **v1.1** — contact form with a small backend (Next.js Server Action, Postgres) and a move to Vercel
- **v2** — an interactive, scroll-driven "Look closer" version with an owner admin
- **v3** — a 3D room with a guestbook
