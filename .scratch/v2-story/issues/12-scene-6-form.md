# 12: Scene 6: connect the Contact form to the letter

**What to build:** Inside the letter, add story-layer inputs (ink-line fields, stamp "Send →" button that compresses on press) that post to the existing `lib/contact-action.ts` via `useActionState`. Keep honeypot `website`, labels, `aria-describedby`/`aria-invalid`, `role="status"` / `role="alert"`, "Sending…" and double-submit blocking, all five result states, and form submit without JS. Do not change `lib/*`, `components/ui/Field`, or `ContactForm`.

Spec: v2 round 1 (`../spec.md`). Design: `docs/v2/DESIGN-v2.md`.

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] Same test cases as v1.1 pass against the letter (invalid fields keep values, consent error, success, honeypot, rate limit, failed save, failed notify, hashed IP). Mock `lib/db`, `lib/email`, headers with `vi.mock`.
- [ ] No change to `lib/`, `drizzle/`, or env vars.
- [ ] Manual check on a Preview deploy: real row in `portfolio-dev`, email with reply-to.
- [ ] Thai explanation: `useActionState`, form state, accessibility wiring.
- [ ] Only story or v1 tokens used; no arbitrary values.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new or changed component, its props and the React concept used.
