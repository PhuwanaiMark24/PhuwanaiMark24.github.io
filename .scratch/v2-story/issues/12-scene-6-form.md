# 12: Scene 6: connect the Contact form to the letter

**What to build:** Inside the letter, add story-layer inputs (ink-line fields, stamp "Send →" button that compresses on press) that post to the existing `lib/contact-action.ts` via `useActionState`. Keep honeypot `website`, labels, `aria-describedby`/`aria-invalid`, `role="status"` / `role="alert"`, "Sending…" and double-submit blocking, all five result states, and form submit without JS. Do not change `lib/*`, `components/ui/Field`, or `ContactForm`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 11

**Status:** done (step a committed as 7aa88c7; step b not committed)

- [x] Same test cases as v1.1 pass against the letter (invalid fields keep values, consent error, success, honeypot, rate limit, failed save, failed notify, hashed IP). Mock `lib/db`, `lib/email`, headers with `vi.mock`.
- [x] No change to `lib/`, `drizzle/`, or env vars.
- [ ] Manual check on a Preview deploy: real row in `portfolio-dev`, email with reply-to.
- [x] Thai explanation: `useActionState`, form state, accessibility wiring.
- [x] Only story or v1 tokens used; no arbitrary values.
- [x] `npm run lint`, `npm test` and `npm run build` pass locally.
- [x] Explanation (in Thai) of each new or changed component, its props and the React concept used.

(Manual check on a Preview deploy stays open: the Owner sends a real message there.)

**Done in two steps (Owner, 9 Dec):** (a) the room is `sticky` and one screen tall, the letter flows over it (commit `7aa88c7`); (b) the form: `LetterForm` + `InkField` (story-layer twins of `ContactForm` and `ui/Field`, which can't be read on paper), tests in `__tests__/scene-six-form.test.tsx`.
**Decisions (Owner, 9 Dec):** checkbox text from content draft §5 ("I accept the privacy notice", link on the last two words, opens `/privacy` in a new tab); the resume tag stays where it was; the "privacy policy" wording in the server's error (`lib/contact-schema.ts`) is left alone and listed in `v2-decisions` for a decision before merge.
**Limits:** the form works without JS in the protocol, but the letter is hidden until the lamp is clicked (needs JS); people without JS use `/skip` (ticket 13 checks it). The stamp's squash by touch (`:active`) could not be reproduced with CDP touch events; it was checked with a mouse press at both phone sizes. Check it on a real phone on the Preview.
**Browser check (Edge/CDP, wrong or empty sends only; the invalid path ends in `sendMessage` before any database or email call):** empty send puts focus on the name field with four errors; Enter in a field submits and focus goes to the first wrong field; the typed values stay; Tab order email, GitHub, resume, name, email, message, consent, privacy notice, Send; the stamp squashes to 0.9 on press and while `aria-disabled`, not with reduced motion; reduced motion shows the lit letter at once and the form works; the lamp and bloom do not move while the letter scrolls; auto-on at about 10 s (8 s + 1.9 s).
