# Spec: Portfolio v2 round 1 — "Room story" (scenes 0, 1, 5, 6 + chrome + Skip the tour)

Status: ready-for-agent (Open questions answered by the Owner on 2026-12-09; tickets in `issues/`)

Sources: `docs/v2/DESIGN-v2.md`, `grill-log-2026-12-09.md`, `v2-decisions-2026-12-08.md`, `v2-content-draft.md`, `v2-tickets-draft.md`, `figma-and-assets.md`, ADR-0003 (admin auth, round 3 only).

## Problem Statement

The v1/v1.1 portfolio is a clean, static page. A Recruiter sees a competent list of sections, but nothing that shows the Owner's personality, motion skills or ability to tell a story. The Owner wants v2 to show movement, new techniques and a distinct presentation, as a stepping stone to a 3D v3. The full v2 is too big to land at once, and a half-finished scroll story would be worse than the current site.

## Solution

Ship v2 in rounds. **Round 1** replaces the home page with a scroll story told through one room, using four scenes plus the controls that wrap them:

- **Scene 0** — loader quote, stitch-line progress, "Open the door", eyes-open reveal.
- **Scene 1** — camera moves to the desk; the laptop screen shows three project Polaroids.
- **Scene 5** — "Where I've been": sky crossfades sunset → dusk → night while three timeline cards appear.
- **Scene 6** — lamp click turns the light on; a letter holds the existing Contact form.
- **Chrome** — Post-it chapter tabs 00–06, sound button, "skip the tour" link.
- **Skip the tour** — a static, complete page in plain v1 tokens. It is also the reduced-motion and no-JS fallback.

Scenes 2, 3, 4 (round 2) and the monochrome project world and admin (round 3) are not built yet. Their chapter tabs still exist and lead to a short static placeholder, so the story never has a hole. Everything story-specific lives in `components/story/` and `app/(story)/`, and the v2 design exceptions (DESIGN-v2 §2) apply only there.

## User Stories

### Visitor (story)
1. As a Visitor, I want a short opening with one quote and a progress line, so that I know something is loading and what mood to expect.
2. As a Visitor, I want to press "Open the door" myself, so that nothing plays (including sound) until I choose.
3. As a Visitor, I want the room to come into focus like opening my eyes, so that the first impression is memorable.
4. As a Visitor, I want typewriter subtitles such as "[ a door creaks open ]" for any sound, so that I can follow without audio.
5. As a Visitor, I want to scroll and have the camera walk to the desk and zoom into the laptop, so that the story moves with my hand.
6. As a Visitor, I want three Polaroids (Portfolio, AI Hackathon, CEDT Capstone) with a short line each, so that I see the Owner's main work quickly.
7. As a Visitor, I want the sky to change from sunset to dusk to night as I scroll "Where I've been", so that time passing is felt, not just read.
8. As a Visitor, I want timeline cards to appear one by one, with the date, title and one line each, so that I can read at my own pace.
9. As a Visitor, I want to open a timeline card to read the longer text, so that I get detail only when I ask for it.
10. As a Visitor, I want the lamp to be the only way to turn the light on in scene 6, so that the end of the story feels earned.
11. As a Visitor, I want a letter with Name, Email, Message and the privacy checkbox, so that I can write to the Owner in the same flow as v1.1.
12. As a Visitor, I want the Send stamp to react when pressed, and the same success, error and rate-limit messages as v1.1, so that I know what happened.
13. As a Visitor, I want links to the Owner's email, GitHub and resume.pdf next to the letter, so that other ways to make contact are one click away.
14. As a Visitor, I want a quote card at the start of scenes 5 and 6, so that each chapter has a line to remember.

### Visitor (chrome and access)
15. As a Visitor, I want Post-it tabs 00–06 that I can click, so that I can jump to a chapter.
16. As a Visitor using a keyboard, I want to tab to the chapter tabs, press Enter or Space, and see which chapter is current, so that I don't need a mouse.
17. As a screen-reader user, I want the tabs in a `nav` with `aria-current` on the current chapter, so that I know where I am.
18. As a Visitor, I want a sound button that is always visible, defaults to quiet and remembers nothing without my click, so that I stay in control of audio.
19. As a Visitor, I want "skip the tour →" on every scene, so that I can read everything as a plain page at any time.
20. As a Visitor who prefers reduced motion, I want whip-pans, parallax, dust, curtains, handwriting and the eyes-open blur turned off and the final state shown still, so that the page is comfortable.
21. As a Visitor with JavaScript off or failing, I want to land on readable content, so that the site is never blank.
22. As a Visitor on Mobile, I want the room images cropped per scene and extra motion reduced, so that the story runs smoothly.
23. As a Visitor, I want text on dark images to sit on paper cards, so that contrast passes.
24. As a Visitor, I want every image to have meaningful alt text with no person's name, so that the story is accessible and private.

### Recruiter / Client
25. As a Recruiter, I want the Skip the tour page to show all round-1 content (projects, Hackathon result, timeline, contact), so that I can scan it in under a minute.
26. As a Recruiter, I want the Hackathon claims stated exactly (30 finalists of 264 teams, Honorable Mention, no rank), so that nothing is overstated.
27. As a Recruiter, I want the Owner's role described honestly (collected data, studied algorithms, briefed AI, read the code), so that I trust the rest.

### Owner
28. As the Owner, I want every number and sentence on the site to come from `v2-content-draft.md` or a `[[TODO]]`, so that no AI-invented content reaches the live site.
29. As the Owner, I want story code isolated in `components/story/` and `app/(story)/`, so that v1 `components/ui/` and the Skip page stay untouched by v2 exceptions.
30. As the Owner, I want round 1 to ship alone as a working site, so that I can apply for internships before rounds 2–3 exist.
31. As the Owner, I want the placeholders for scenes 2–4 to be short static text, so that no scene looks broken.
32. As the Owner, I want every new component explained in Thai (what, props, React concept, GSAP cleanup), so that I learn while I build.
33. As the Owner, I want to approve each package install (GSAP, fonts if needed), so that dependencies don't appear without me.

## Implementation Decisions

### Routes and shell
- `/` becomes the story (route group `app/(story)/`). The Skip the tour page is a new static route at **`/skip`**, built from v1 components and tokens only. It holds **round-1 content only** (from `v2-content-draft.md`); the old About content is not used. The v1 `Navbar` appears only on `/skip`, and its links must match the sections that exist there.
- The story shell is a Client Component that owns scroll position, current chapter and the reduced-motion flag. Scenes receive these as props. Scene images load lazily, one scene ahead. No global state library.
- The home page `<h1>` (Owner's name) is `sr-only` from ticket 03 (Scene 0 shows a quote, not the name). It becomes visible in the scene 1 ticket (1.07). Open Graph metadata for `/` is added in the QA ticket (1.12 / issue 13); the site has none today.
- Scene 0 wake-up (ticket 07, revised): a sleepy 5-second wake-up instead of one smooth opening. Lids open 40% with a 10px blur (0–1.6 s), sink to 25% (1.6–2.6 s), blink (2.6–2.75 s), reopen to 40% (2.75–3.0 s), then open fully while the blur goes to sharp (3.0–5.0 s). All numbers live in `components/story/motion.ts`. One `gsap.timeline` inside the existing `gsap.context`; the blur changes in steps (12, or 6 on narrow screens, with 5px instead of 10px) and `will-change` is set only while it plays. The lids are removed when it ends.
- Scene 0 door light (ticket 07, revised again): no stitch line (the loader shows only the quote, with the same failsafes). "Open the door" is plain `text-h1` text that fades in and out until pressed, with a clear focus outline. After pressing, a bar of `paper` light opens in the black screen and widens to fill it (1.5 s), then fades (0.5 s) as the sleepy wake-up starts. Total about 6.65 s; all numbers in `components/story/motion.ts`. Reduced motion is unchanged.
- Scene 0 wooden door (ticket 07, revised again): the light bar is replaced by a CSS wooden door (hinge on the right, free edge swings into the room). Sequence: door appears, knob turns, slow crack (0.9 s), short pause (0.15 s), fast swing (0.9 s) over growing cream light, then door and light fade as the sleepy wake-up starts (about 7.7 s in total). Subtitle starts with the creak. All numbers and the hinge side live in `components/story/motion.ts`. Reduced motion unchanged (no door).
- Scene 0 door photo (ticket 07, revised again): the CSS door is replaced by `public/story/door-tall.webp` (938x1024, taller than the screen so the swinging door still covers top and bottom; still jambs plus a leaf that turns around the hinge; preloaded during the loader; plain dark wood fallback if it fails). The knob step is now a short rattle. Timing, light, shade, hinge switch and reduced motion unchanged.
- Scene 0 white hold (ticket 07, revised again): after the door is fully open and the screen is white, it stays white for `door.whiteHold` (1.2 s) before the fade and the wake-up start. Total about 8.9 s. The subtitle stays, scroll unlocks on the press, reduced motion unchanged.
- Scene 1 desk (ticket 08): a 300vh track with a sticky stage; the camera grows the desk photo (3840 px) 1 to 1.8 around the laptop with a scroll scrub; the chapter card (+2 degrees, with the Owner's name as the page's one `<h1>`) falls in once, then the tape, the hint and the arrow. Reduced motion: still desk, everything visible. Zoom into the laptop and the Polaroids are ticket 09.
- Scene 0 and reduced motion: the room image is shown sharp with quote 1 on a paper card; there is no "Open the door" button and scroll is not locked; chapter tabs are shown. With normal motion, scroll is locked and the chapter tabs are hidden until the Visitor presses "Open the door" (the skip link is always shown). If the image fails or takes longer than ~8 seconds, the button appears and scroll unlocks on its own, so nobody is stuck on the loader.
- Reduced motion: **no redirect.** The story renders with all motion off and shows each scene's final state still; the "skip the tour" link stays visible. No JS: the story page includes a `<noscript>` link to `/skip`.
- `next.config.ts` keeps `images: { unoptimized: true }`, no `output: 'export'`, Cache Components and Partial Prefetching off. Room images are plain assets from `public/story/rooms/` (nine WebP files, already in the repo working tree).
- Pages without changing data stay static. The only dynamic piece is the existing Contact Server Action.

### Tokens and fonts (ticket 1.01)
- Add story tokens to `app/globals.css` `@theme` with semantic names: paper `#fbf6e8`, ink `#1f2433`, tape `#f2b04c` at 75%, sticky-yellow/blue/pink/green, stamp `#b82438`, void `#121212`/`#171717`, rule `#9ec7eb` at 70%; two shadow levels; a tilt scale (−3° … +3°); motion durations (fast/base/slow) and two easings. No arbitrary values.
- Fonts via `next/font/google` (approved), loaded only for the story route group: Instrument Serif (+ Italic) and Special Elite. Before first use, confirm each font's license from its Google Fonts / source page (DESIGN-v2 E1) and report it to the Owner. Caveat is allowed temporarily for small hand-lettered labels only; the Owner's own handwriting SVG replaces it in round 2.
- Gradients only for the vignette and light/sky effects on room images (E4). No gradients on buttons, cards, forms. Grayscale filter is not used in round 1 (E5 is round 3).

### Motion
- GSAP with ScrollTrigger drives scene motion; CSS drives micro-interactions. Owner approved installing **`gsap` only** (not `@gsap/react`). Install at the start of the first ticket that uses it (1.03), after confirming from GSAP's own docs that its license allows this use (portfolio site, free tier incl. ScrollTrigger). Stop and ask if the license is unclear. One headline motion per scene (see table in `v2-decisions`); extras are optional and cut first when time is short.
- Every GSAP setup runs in `useEffect` (or `useGSAP` if the Owner approves that helper) and returns a cleanup that kills timelines and ScrollTriggers.
- Reduced motion turns off: whip-pan, parallax, dust, curtain, handwriting draw, eyes-open blur, typewriter animation. Final state is shown still. **ScrollTrigger in reduced motion:** the shell keeps using ScrollTrigger only to watch which scene is on screen (the chapter tabs need it). It starts no tween or timeline, so nothing moves. Scene motion is not created at all. Mobile disables the extras, keeps the headline motion where cheap.
- Image budget: each room WebP ≤ ~300 KB at 2560 px. Mobile uses CSS crop (`object-position` per scene), no new images.

### Scenes
- **Scene 0.** Shows only quote 1 ("Great code won't save you if you can't work with AI."). A stitch line fills as the first image preloads. "Open the door" is a real `<button>`. On click: eyes-open reveal (blur → sharp, eyelid edge opens), door sound if sound is on, typewriter subtitle "[ a door creaks open ]". The Open button also unlocks scroll.
- **Scene 1.** Image `room-desk`. Chapter card "What I've built" falls in with tape added after. Handwritten "come closer" hint. Scroll walks the camera to the desk then zooms into the laptop; three Polaroids appear (texts in content §2: Portfolio, AI Hackathon, CEDT Capstone). No epigraph.
- **Scene 5.** Three states from `room-2-sunset`, `room-3-dusk`, `room-4-night`, crossfaded by scroll. Three timeline cards appear in turn, tilted ±1.5° alternately; not-yet-shown cards are dashed outlines. The time badge swaps sunset/dusk/night. Epigraph: "Everything moves so fast, you forget who you are." Long text per card opens on click (content §4).
- **Scene 6.** Starts dark (`void`). The lamp is a real, labelled `<button>` (not just a picture hot-spot). Click: `room-5-lamp` fades in, light blooms from the lamp, letter slides in. Epigraph: "Don't copy anyone. It always starts with you." Heading "Let's talk." and the confirmed contact copy. No phone number.
- **Scenes 2–4 placeholders.** Tabs 02–04 scroll to a still card showing only the chapter name, its quote from `v2-content-draft.md` §1, and "coming soon": 02 "I believe" (quote 2), 03 "What I'm into" (quote 3), 04 "How I work" (quote 4). No invented content. Each card uses the story-layer paper style.

### Chrome
- Chapter tabs: a `nav` containing seven `<button>`s (00–06), Post-it colours cycling over four, active tab offset left. Click scrolls to the scene; Enter/Space work; `aria-current="step"` on the current one. Position per Figma (70×50, right edge, y = 140 + i×62).
- Sound button: **hidden in round 1** until a sound file exists. The chrome leaves a reserved slot (fixed position, no layout shift) and the shell keeps a `soundOn` state ready, so adding the button later is a small diff. When a file arrives: default off until the first user gesture, then quiet, with a clear license, and subtitles accompany it. The door subtitle "[ a door creaks open ]" is shown regardless.
- "skip the tour →": a plain `<Link>` to the Skip page, visible on every scene.
- Scroll progress: thin line tied to scroll (CSS or GSAP).

### Contact in scene 6
- Reuse, unchanged, `lib/contact-action.ts`, `lib/contact-schema.ts`, `lib/db`, `lib/email.ts`, and the five-state result (`idle`, `invalid`, `success`, `rate-limited`, `failed`). No new Server Action, no Route Handler, no middleware.
- The story letter uses its own story-layer inputs (ink-line fields, stamp button). `components/ui/Field` and `Checkbox` stay as-is; the Skip page keeps the v1.1 ContactForm. Both forms post to the same action.
- Keep honeypot `website`, the accessible error wiring (`aria-describedby`, `aria-invalid`), `role="status"` / `role="alert"` regions, and the form submitting without JS.
- Send stamp compresses on press; pending state shows "Sending…" and blocks double submit.

### Skip the tour page
- Static, indexable, v1 tokens only, built from existing `components/ui/`, at `/skip`. Sections: What I've built (three Polaroid projects as plain cards), Where I've been (timeline with long texts), Contact (the existing form), plus links. Round-1 content only; scenes 2–4 appear later when they exist. It carries the v1 `Navbar` and `Footer`.
- This page is the reduced-motion and no-JS target. All text that matters in the story must also be here.

### Content rules
- All copy comes from `v2-content-draft.md`. Missing items stay `[[TODO: ...]]`; the CI check `check-no-todo.sh` fails on any `[[TODO` in the build, so a TODO cannot ship by accident. Round-1 content is complete per the draft (§6).
- Do not state a Hackathon rank. Do not name team members. No phone number. No LinkedIn.

## Testing Decisions

- A good test drives the app as a Visitor and checks what they can see or what leaves the system. It does not test GSAP internals, Tailwind classes or pixel positions.
- **Seam A (existing, extended):** render the Skip the tour page. Checks: the three projects, the Hackathon line with its exact facts, the three timeline entries with long text, the contact form and its existing cases (same as v1.1: invalid fields, consent, success, honeypot, rate limit, failure, notifier failure, hashed IP). `lib/db`, `lib/email`, headers mocked with `vi.mock`. No real services.
- **Seam C (new): the story shell with GSAP mocked.** Render the shell with `matchMedia` set to reduced motion and to normal. Checks: scene 0 shows quote 1 only and an "Open the door" button; pressing it reveals scene 1; the nav has seven buttons with correct `aria-current`; clicking a tab calls scroll-to for that scene; the "skip the tour" link points to `/skip`; no sound button is rendered in round 1; with reduced motion no tween or timeline is started (the shell still watches the scroll for the current chapter) and the final state content is present.
- **Scene 6 form:** one test renders the story letter and submits through the same mocked boundaries to prove it uses the same action and shows the same results.
- **Shell checks:** `scripts/check-output.sh` gains `/` (story) and `/skip`. Rules: no `[[TODO`, a `/skip` link and a `<noscript>` link on `/`, `/skip` indexable, nine room images exist, Styleguide still noindex.
- **Manual (ticket 1.12):** reduced-motion on every scene, mobile crop, Lighthouse (Performance, Accessibility), keyboard-only walk-through, sound off-by-default, Preview deploy with the real form.
- Not tested automatically: animation timing and feel, audio playback, visual fidelity to Figma.
- Prior art: v1.1 home-page test and form test (React Testing Library, queries by role and label).

## Out of Scope (round 1)

- Scenes 2, 3, 4 (round 2); monochrome project world, motion extras, `/admin`, Quotes table and Messages admin (round 3, ADR-0003).
- The Owner's handwriting SVG (round 2); Caveat only as a temporary stand-in.
- Capstone screenshots in the black-and-white world (need blurring first; round 3). The scene 1 Polaroids got their pictures in round 1 (Owner's decision, 9 Dec).
- Custom domain, analytics, CMS, i18n, a v3 3D room.
- Any change to `components/ui/` visuals, to `DESIGN.md`, or to the v1.1 backend.
- Serving v1 (it stays on Vercel `portfolio-v1`, branch `v1`).

## Decisions on the former open questions (Owner, 2026-12-09)

1. Skip page URL: `/skip`.
2. Reduced motion: still story, no redirect; `<noscript>` link to `/skip`.
3. Skip page: round-1 content only, not the old About.
4. `gsap` only, installed when 1.03 starts; license confirmed from GSAP docs first. `@gsap/react` not installed.
5. `next/font/google` approved; confirm both font licenses before use.
6. Sound button hidden in round 1; slot and state reserved.
7. Tabs 02–04 lead to still cards: chapter name + quote + "coming soon".
8. v1 `Navbar` only on `/skip`.
9. The uncommitted `CLAUDE.md` diff is the Owner's (roadmap note + `docs/v2` pointer). Keep it as is.

## Further Notes

- Branch: work continues on `v2-round1`. Per CLAUDE.md, one ticket = one short branch + PR with green CI; no commit, push or install without asking.
- Ticket order (from `v2-tickets-draft.md`): 1.01 tokens/fonts → 1.02 Skip page → 1.03 shell → 1.04 chrome → 1.05/1.06 scene 0 → 1.07/1.08 scene 1 → 1.09 scene 5 → 1.10/1.11 scene 6 → 1.12 QA. 1.03 before every scene; 1.04 before 1.05–1.10.
- Figma file `a8YxaurnH4hbl1bedA2Ioo` holds the mockups. `figma-and-assets.md` lists coordinates (approximate, 1280×720). Use the Figma MCP only if more accuracy is needed.
- Next.js 16 may differ from what is remembered: read `node_modules/next/dist/docs/` before using route groups, `next/font`, metadata and Server Actions in new files.
