# v3 roadmap, phases and dates

Status: **draft for the Owner to approve** (2026-12-13). Target: **v3.0.0 by 2026-12-31**. Not a rush, but the date is real, so this file also says what is cut first.

Related: `STORY-TIMELINE.md` (what happens), `README.md` (rules), `.scratch/v3-room/issues/` (39 tickets, hard cap 50 for all of v3).

## What "done" means for v3.0

1. A Visitor opens `/`, presses "Open the door", and looks around a 3D work room built in Blender.
2. The seven hotspots work (laptop, notebook, shelf, board, window, TV, lamp), by mouse, touch and keyboard.
3. The TV plays v2. v2 itself is untouched and also lives at `/story`.
4. The Owner has a working `/admin` (login, see and delete Messages).
5. A phone opens it with lower quality. No WebGL or reduced motion goes to v2.
6. Tests, lint, build, `check-no-todo.sh` and the checklist in `docs/RELEASE-v3.md` pass.

**Not in v3.0:** more rooms (the rest of the house), the guestbook, the `quotes` table in `/admin`, sound.

## Phases

Tickets are numbered once across the whole effort (01 to 39). Ticket count per phase is a limit, not a goal.

| Phase | What | Tickets | Who does the hard part | Target dates |
|---|---|---|---|---|
| 0 | Plans that the rest depends on (DESIGN-v3, ADR-0004, glossary) | 01 to 03 | Claude drafts, Owner approves | 13 to 15 Dec |
| A | `/admin` (ADR-0003) | 04 to 12 | Claude Code | 14 to 22 Dec |
| B | Blender: model, bake, export | 13 to 18 | **Owner** (Claude writes guides, reviews pictures) | 13 to 27 Dec, in parallel with A and C |
| C | 3D engine in the browser (stand-in boxes first, real room when B delivers) | 19 to 27 | Claude Code | 20 to 26 Dec |
| D | TV, the move of v2 to `/story`, fallbacks | 28 to 33 | Claude Code | 24 to 28 Dec |
| E | Content, credits, flip `/`, checks, tag | 34 to 39 | both | 28 to 31 Dec |

That is 39 tickets. Up to 11 more are reserved for v3.1 (cap 50 in total).

## Release steps (small releases, not one big one)

| When | Release | What goes live |
|---|---|---|
| about 22 Dec | `v2.1.0` | `/admin`. Visible change for the Owner only. |
| 20 to 28 Dec | no tag | `/room` is merged in small PRs but is **not linked and is `noindex`**, so Production visitors never see half a room. |
| 31 Dec | `v3.0.0` | `/` becomes the 3D room, `/story` is v2. |

Each ticket is its own short branch and PR. CI on the PR must be green before the Owner merges (Vercel Deployment Checks are not set up).

## Gates and the cut list

| Date | Gate | If it fails |
|---|---|---|
| 22 Dec | `/admin` live on Production | Cut ticket 12's extras. Do not start phase E before it is live. |
| 24 Dec | Ticket 17 done: a baked room as a `.glb` that loads | Use free models with the right licence (CC BY) for most objects and model only the Owner's own things. This needs the `/credits` page (ticket 35). |
| 26 Dec | Phase C: a room you can look around, with one working hotspot | Drop ticket 27 (time of day) and ship with one fixed light. |
| 28 Dec | Phase D: the TV plays v2 | Drop ticket 32 (phone TV) and 31's polish, and make the TV a plain link to `/story`. |
| 29 Dec | Real phone check (ticket 38) | Lower the quality tier further. Never remove the fallback. |

**What is cut first, in order:** the lamp-lit variant, the time-of-day swap, the TV on phones, the TV inside the 3D scene (a link instead). **Never cut:** the fallback to v2, the `/details` link, keyboard access to the hotspots, the content rules.

## Risks to watch

- **Blender is new to the Owner.** The plan tests the whole pipeline with a tiny scene first (ticket 14) so a surprise shows up in week one, not week three.
- **The Owner reads every diff.** 39 tickets in 18 days is about two a day. Tickets are written small on purpose. If review falls behind, stop starting new tickets.
- **Moving v2 to `/story`** touches links in v2 and its tests. Ticket 28 does only the move, with no behaviour change, and keeps `/` on v2 until ticket 36.
- **An iframe inside a 3D scene** can fight with scroll and focus. Tickets 29 to 31 exist for that. If it gets ugly, the fallback is a plain link.
- **Page weight.** The v2 pictures are about 6 MB. The iframe loads only when the Visitor goes to the TV.

## Decisions already made (2026-12-13, by the Owner)

- v3 is the whole house in the end, but v3.0 is one room.
- v2 plays on a TV inside the house.
- `/admin` comes first.
- Phones get 3D at lower quality.
- v3.0 must be out this month, and later versions ship in small steps.

## Decisions still open (answer in `DESIGN-v3.md`, ticket 01)

- Which rooms the house has and what each holds (for v3.1).
- The exact rule for how the day passes (the proposal is in `STORY-TIMELINE.md`).
- Whether v3 may reuse the v2 dialogs. The recommendation is **no**: v3 builds its own small card from `components/ui/` and the same content, so the rule in DESIGN-v2 §1 is not broken.
- Performance budget numbers (proposal: Lighthouse performance 90 or more, accessibility 95 or more, the room `.glb` plus textures about 5 MB on desktop and less for the low tier).
- The login method for the guestbook (needs ADR-0005, only for v3.2).
