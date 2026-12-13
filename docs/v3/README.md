# docs/v3: v3 "Dad's House" (3D) and how to work on it

Status: **plan, nothing built** (2026-12-13). `DESIGN-v3.md` is accepted. ADR-0004 is proposed. Read this first, then the two files next to it.

1. `STORY-TIMELINE.md` the story, chapter by chapter, and what each object opens (Thai)
2. `TECH-PLAN.md` what we learned from the Maxime Guillon reference code, the Blender pipeline, budgets (Thai)
3. `ROADMAP.md` phases, dates, gates, what is cut first (Thai)
4. `../../.scratch/v3-house/issues/` the 43 tickets (cap 50 for all of v3)

Also read before any v3 ticket: `CLAUDE.md`, `BRIEF.md`, `DESIGN.md`, `docs/v2/DESIGN-v2.md`, `docs/adr/` (ADR-0003 for `/admin`), `GLOSSARY.md`. When `DESIGN-v3.md` and ADR-0004 exist (tickets 01 and 02) they are read too. If a ticket conflicts with any of them, stop and say so before writing code.

## In one paragraph

v3 is a scroll story in a 3D world. The Visitor plays a child who comes by taxi to the house of a father (Mark) who is away, and explores it room by room to learn who he is and what he does. The ground floor shows who he is, the TV plays v2 as "Dad's old website", and a secret room upstairs (the v2 room in 3D) shows his work in depth. The story ends by flying into Dad's laptop screen and landing on `/details`. Blender scenes are built mostly by Claude through the Blender connector, from free CC0 assets, with the Owner in control. Same Next.js site, Vercel and Supabase. v2 is not rewritten: it moves to `/story`.

## Rules for every v3 ticket (on top of CLAUDE.md)

These are for Claude Code and for anyone reviewing. GitHub CI enforces the checkable ones.

**Process**
- One ticket, one short branch, one small diff. Never touch `main`, `v1` or an old v2 branch directly.
- Do not commit, push, or install a package without asking. The 3D packages (three, @react-three/fiber, @react-three/drei, and gltf tooling) are installed by the Owner after the ticket says which and why.
- Bash on Windows: one short command at a time. No pipes, no `;`, no `sed`, no heredocs. Make and change files with Edit, Write and Read.
- Check `node_modules/next/dist/docs/` before using a Next.js 16 API. Check each package's own docs and its peer dependencies (React 19.3, Next 16.4) before proposing it.
- Before saying done: `npm test`, `npm run lint`, `npm run build`. `bash scripts/check-no-todo.sh` after a build.
- Explain every new or changed component to the Owner in Thai: what it does, its props, which React idea it uses.

**Content**
- Never invent content (names, projects, links, numbers, hotspot text). Use `[[TODO: ...]]`.
- Site text: no colons, no pipe characters, no real game names. Hackathon: Honorable Mention only, never a rank.
- Words live in `content/` (one source). 3D code reads them, it does not copy them.

**Design and code**
- Only tokens from `app/globals.css`. No arbitrary values. No emoji as icons. Icons from `lucide-react`.
- Do not import anything from `components/story/` into v3 code (DESIGN-v2 §1) unless `DESIGN-v3.md` says it may.
- Put every number and decision of the 3D scene in **pure functions** (like `components/story/motion.ts`), so they are tested without WebGL. jsdom has no WebGL: do not try to render a Canvas in unit tests. Test the functions, test the DOM parts, and check the Canvas by eye and with `scripts/check-browser.mjs`.
- GSAP: follow the rules in the v2 notes (`gsap.context` and `revert` in every cleanup, `set` and `to` instead of `from` for scrubbed motion, no CSS transition on a property GSAP controls).
- Every effect has a cleanup and is safe in React Strict Mode (runs twice).

**Fallback and access (never negotiable)**
- No WebGL, a weak device, or reduced motion goes to `/details` (with a link to v2 at `/story`), as decided in `DESIGN-v3.md`. Content is never only in 3D.
- Every hotspot is also a real, focusable button in the page. No sound before a press.

**Backend, secrets, migrations (same as v1.1)**
- Server Action plus `useActionState`. No Route Handler or middleware without a new ADR. `/admin` follows ADR-0003 (check access in the page and in every action, not in middleware).
- Secrets are server-only, never `NEXT_PUBLIC_`, never logged, never committed. New names go into `.env.example` without values.
- Claude Code runs `drizzle-kit generate`. The **Owner** runs `drizzle-kit migrate`, dev first, then production. Never `drizzle-kit push`. Never migrate production yourself.
- Tests never call a real service. Mock `lib/db` and `lib/email` with `vi.mock`.

**Assets and repo size (the repo is public)**
- `.blend` files, raw renders, and original photos stay **outside** the repo (`D:\Projects\portfolio-assets\v3\`). Only the optimised `.glb` and its textures go in `public/house/`. Blender Python scripts are code and live in `tools/blender/`.
- Before Claude runs a big change through the Blender connector, the Owner saves a numbered copy of the `.blend`.
- No real brand, logo or game name on any model or texture (a taxi, a shampoo bottle, a controller).
- Sound and music only with a free licence (CC0 or one that allows this use). Never copyrighted songs. A favourite song may appear only as a written title, never lyrics.
- Every model, font or picture that is not the Owner's own needs its licence recorded and a line on `/credits`. Room pictures made with AI are credited too.

## What GitHub CI must check for v3 (extend, do not replace)

`npm run lint`, `npm test`, `npm run build`, `check-no-todo.sh`, `check-output.sh` (pages `/`, `/story`, `/details`, `/privacy`, `/credits`, and `/admin/login` must answer; `/admin` pages must be `noindex`; `/house` must be `noindex` until it is released), and a size check that fails when the `.glb` in `public/` is over the budget in `DESIGN-v3.md`.
