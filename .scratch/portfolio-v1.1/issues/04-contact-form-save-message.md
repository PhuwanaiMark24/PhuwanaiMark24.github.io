# 04: Contact form: send and save a Message

**What to build:** A Visitor fills in the Contact form in the Contact Section (Name, Email, Message, consent with a link to the Privacy page) and sends it. Mistakes show an error under the exact field, and what they typed stays in the form. A valid send saves the Message to the database and shows the success message. If saving fails, the Visitor sees the failure message with a `mailto` link to the Owner. The `mailto`, Resume and GitHub buttons stay in the Contact Section. On a Large screen the form and the buttons sit side by side. On Mobile the form comes first.

This is the tracer bullet through every layer:
- **UI:** new Base components Field and Checkbox, the `danger` Token, and the Contact form as a Client Component using `useActionState`
- **Validation:** the single Zod schema
- **Server:** the Server Action, with the result states and processing order from the spec. Steps 1 (honeypot), 3 (rate limit) and 5 (notify) are left out here: they come in 06 and 05.
- **Database:** the message store's **save Message** operation, the `messages` table and its first committed migration, RLS on with no policies, and an example env file

**Merge rule (Owner decision):** 04, 05 and 06 must not reach Production one at a time. Each merges into **one v1.1 integration branch: `v1.1-contact-form`** (Owner decision, 2026-12-04). That branch already holds 01–03, so the Vercel server from 01 is in place under this work, while `main` is still the v1 static site. They are tested together on that branch's Preview deploy (against `portfolio-dev`), then the whole branch (01–06) merges into `main` in one go. See ticket 06.

New packages: Drizzle ORM, drizzle-kit, a Postgres driver, Zod. Ask the Owner before installing each one.

Owner steps: create the `portfolio-dev` and `portfolio-prod` Supabase projects, set `DATABASE_URL` for each Vercel environment, run the migration on dev (and on prod just before the integration branch merges into `main`).

Spec: Contact form (client), Server Action and the form contract, Message store, Configuration, Testing Decisions. DESIGN.md §8 Form controls. BRIEF §7.1.

**Blocked by:** 01 (needs a server), 03 (the consent label links to the Privacy page)

**Status:** ready-for-agent

- [ ] Seam A tests: labelled fields and a consent checkbox linking to `/privacy`. The `mailto`, Resume and GitHub links are still present.
- [ ] Seam A tests: each invalid field (empty name, bad email, Message too short, Message too long, consent unchecked) shows its own error from BRIEF §7.1, typed values are kept, and the store is not called.
- [ ] Seam A tests: a valid send saves the trimmed values once and shows the success message.
- [ ] Seam A test: when saving fails, the failure message and the `mailto` link appear.
- [ ] Only the message store and the request headers are mocked. The real Server Action and Zod run.
- [ ] The send button shows "Sending…" and is disabled while pending. Errors are tied to their fields (`aria-describedby`, `aria-invalid`). Results are announced (`role="status"` / `role="alert"`).
- [ ] The `danger` Token is added to the theme and shown on the Styleguide, along with Field and Checkbox.
- [ ] The migration SQL is committed and creates `messages` with RLS on. No `push`.
- [ ] No secret has the `NEXT_PUBLIC_` prefix. No `.env` file with values is committed.
- [ ] The success text is a Placeholder until the Owner supplies it.
- [ ] Manual check on the integration branch's Preview: a real row appears in `portfolio-dev`.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of each new component (what it does, props, React concept: `"use client"`, `useActionState`, Server Action) and of the store module's interface.
