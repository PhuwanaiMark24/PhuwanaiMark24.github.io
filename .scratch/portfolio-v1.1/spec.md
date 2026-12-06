# Spec: Portfolio v1.1 — Contact form and move to Vercel

Status: ready-for-agent

## Problem Statement

The Owner is applying for full-stack roles, but the live portfolio is a static site on GitHub Pages with no backend at all. A Recruiter reading it sees a Frontend Developer with nothing on the server side to back up a "Full-stack" title. A Visitor who wants to get in touch has only a `mailto` link. That link depends on a configured mail app, gives no confirmation that anything was sent, and is easy to give up on. GitHub Pages cannot run server code, so the site cannot accept a Message even if the Owner wanted it to.

## Solution

Move hosting to Vercel and add a Contact form to the Contact Section. A Visitor enters their name, email and Message, agrees to the Privacy page, and sends. The Message is saved to a database and the Owner gets an email they can reply to directly. Spam is held back by a hidden honeypot field and a limit of 3 sends per hour from one IP address. The `mailto` link stays as a fallback. A new Privacy page explains what is collected and why, as PDPA requires. The old GitHub Pages URL redirects to the new one, so links already sent out keep working. After a real Message has gone through in production, the site's displayed role changes from Frontend Developer to Full-stack Developer everywhere at once (the Title flip).

## User Stories

### Visitor sending a Message

1. As a Visitor, I want a Contact form in the Contact Section, so that I can reach the Owner without leaving the site or opening a mail app.
2. As a Visitor, I want each field to have a visible label above it, so that I know what to type even after I have started typing.
3. As a Visitor, I want to enter my name, my email and a Message, so that the Owner knows who I am and how to reply.
4. As a Visitor, I want to see an error under the exact field I got wrong, so that I can fix it without guessing.
5. As a Visitor, I want to be told when my name is empty, so that I don't send an anonymous Message by mistake.
6. As a Visitor, I want to be told when my email is not valid, so that the Owner can actually reply to me.
7. As a Visitor, I want to be told when my Message is too short (under 10 characters), so that I send something the Owner can act on.
8. As a Visitor, I want to be told when my Message is too long (over 2,000 characters), so that I know to shorten it instead of losing it silently.
9. As a Visitor, I want leading and trailing spaces ignored, so that a field with only spaces is not treated as filled in.
10. As a Visitor, I want what I typed to stay in the form when there is an error, so that I don't have to type my Message again.
11. As a Visitor, I want a consent checkbox that links to the Privacy page, so that I can read what happens to my data before I agree.
12. As a Visitor, I want to be told I must agree before sending, so that I understand why the form did not send.
13. As a Visitor, I want the send button to show "Sending…" and stop accepting clicks while sending, so that I don't send the same Message twice.
14. As a Visitor, I want a clear success message after sending, so that I know the Owner received it.
15. As a Visitor, I want a clear error with the Owner's email address as a `mailto` link when sending fails, so that I still have a way to reach the Owner.
16. As a Visitor, I want to be told when I have sent too many Messages in a short time, with the `mailto` link, so that I know to wait or email instead.
17. As a Visitor, I want the form to work even if JavaScript has not loaded yet, so that a slow connection doesn't stop me from sending.
18. As a Visitor using a keyboard, I want to tab through the fields, the checkbox, the Privacy page link and the send button in order, with a visible focus ring, so that I can use the form without a mouse.
19. As a Visitor using a screen reader, I want each field's error read out and linked to its field, so that I know which field is wrong.
20. As a Visitor using a screen reader, I want the success or failure message announced, so that I know the outcome without hunting for it.
21. As a Visitor using a screen reader, I want the hidden honeypot field to be skipped, so that I am never confused by a field I can't see.
22. As a Visitor on Mobile, I want the form above the Resume, email and GitHub buttons, so that the main way to make contact comes first.
23. As a Visitor on a Large screen, I want the form and the other contact options side by side, so that I can see every way to get in touch at once.
24. As a Visitor who prefers email, I want the `mailto` link to stay in the Contact Section, so that I can use my own mail app.

### Visitor and privacy

25. As a Visitor, I want a Privacy page that lists what is collected (name, email, Message, consent, time, and a hashed IP for at most one hour), so that I know what I am handing over.
26. As a Visitor, I want the Privacy page to say why the data is collected (only to reply to me), so that I can trust it won't be misused.
27. As a Visitor, I want the Privacy page to name who processes my data (Vercel, Supabase, Resend), so that I know where it goes.
28. As a Visitor, I want the Privacy page to say Messages are kept for 12 months, so that I know they won't be kept forever.
29. As a Visitor, I want the Privacy page to tell me how to ask for my data to be shown or deleted, so that I can use my PDPA rights.
30. As a Visitor, I want my IP address never stored in readable form, so that sending a Message doesn't leave a trace that identifies my connection.
31. As a Visitor, I want the Privacy page to look like the rest of the site and have a way back to it, so that it doesn't feel like a different site.

### Recruiter and Client

32. As a Recruiter, I want to see a working Contact form backed by a real database and email, so that I believe the Owner can build full-stack features.
33. As a Recruiter, I want the Owner's displayed role to say Full-stack Developer only once that is shown to be true, so that the claim is backed by the site itself.
34. As a Recruiter, I want old links to `phuwanaimark24.github.io` (on the Resume or an application) to still reach the portfolio, so that I don't hit a dead page.
35. As a Client, I want to describe my project in the Contact form, so that the Owner gets my request in writing with my email attached.
36. As a Recruiter or Client, I want the Owner's reply to come straight to my inbox, so that the conversation carries on by email.

### Owner

37. As the Owner, I want an email for each new Message, so that I notice it quickly.
38. As the Owner, I want that email's reply-to set to the Visitor's email, so that I can press Reply in Gmail and answer at once.
39. As the Owner, I want every Message saved in the database even if the notification email fails, so that I never lose a Message.
40. As the Owner, I want email failures logged in Vercel, so that I can see when notifications stop working.
41. As the Owner, I want bots that fill the honeypot to be told "success" while nothing is saved or sent, so that they learn nothing and my inbox stays clean.
42. As the Owner, I want no more than 3 sends per hour from one IP address, so that one person or script can't flood me.
43. As the Owner, I want old IP hashes deleted automatically, so that the anti-spam data never outlives its purpose.
44. As the Owner, I want test Messages from local development and Preview deploys kept in a separate database from real ones, so that real personal data stays clean and a bad migration hits dev first.
45. As the Owner, I want migrations as committed SQL files that I run myself, first on dev and then on prod, so that I read every schema change and nothing irreversible happens without me.
46. As the Owner, I want all secrets to stay on the server and out of the repo, so that nobody can read my database or send email as me.
47. As the Owner, I want the database tables closed to Supabase's public API, so that the only way in is through my server code.
48. As the Owner, I want every push to `main` deployed to Vercel only after lint, tests, build and page checks pass, so that a broken site never goes live.
49. As the Owner, I want every pull request to get a Preview deploy, so that I can try the real form against the dev database before merging.
50. As the Owner, I want the build checks to keep failing on any `[[TODO` Placeholder, a missing Resume, an indexable Styleguide, a noindex home page or a missing Privacy page, so that the v1 safety net still works after the move.
51. As the Owner, I want to write the success text, the too-many-messages text, the Privacy page text and the Title flip text myself, so that no AI-invented words reach the live site.
52. As the Owner, I want the Title flip done in one ticket that changes the role everywhere at once (Hero, page metadata, About, Skills, the portfolio Project card), so that the site never contradicts itself.
53. As the Owner, I want to delete a Message by hand when a Visitor asks or when it turns 12 months old, so that I can meet the retention promise before v2 brings an admin page.

## Implementation Decisions

### Hosting and build

- Hosting moves from GitHub Pages to Vercel through Vercel's Git integration. `main` deploys to Production and every PR gets a Preview. The site uses the `*.vercel.app` URL. There is no custom domain.
- Production deploys must wait for the GitHub checks to pass. Use Vercel's setting for this if it still exists. Otherwise, use branch protection on `main`. Verify which one applies when doing the ticket.
- Remove the static export setting from the Next.js config. Keep image optimization off. Keep Cache Components and Partial Prefetching off (ADR-0001, updated by ADR-0002). Pages without changing data (home, Privacy page, Styleguide) must still render as static.
- GitHub Pages stops building the Next.js app. Its workflow job deploys only a small redirect folder: a home page and a 404 page, each with a meta refresh and a canonical link to the Vercel URL.
- The GitHub Actions workflow still runs lint, test and build on every push and PR. The build-output check script no longer scans an export folder. It starts the production server (`next start`) and fetches `/`, `/styleguide`, `/privacy` and `/resume.pdf` over HTTP. It applies the v1 rules (no `[[TODO`, Resume exists, home page indexable, Styleguide noindex) and one new rule: the Privacy page exists.
- The migration ticket goes first. No backend code lands before it.

### Contact form (client)

- The Contact form is a Client Component in the Contact Section. It uses React's `useActionState` with the Server Action, so the pending state and the returned result drive the UI and the form still submits before JavaScript loads.
- Two new Base components are made only from Tokens, per DESIGN.md §8 Form controls: a **Field** (label, input or textarea, error text tied with `aria-describedby`, `aria-invalid` when wrong) and a **Checkbox** (checkbox with a label that can contain a link).
- Field names are `name`, `email`, `message`, `consent`, plus the honeypot `website`. The honeypot wrapper is moved off-screen and `aria-hidden`. The input has `tabIndex -1` and `autoComplete off`. It must not be `type="hidden"` and must not be `display: none`.
- Layout: two columns on a Large screen (form on the left, the three existing buttons stacked on the right). On Mobile the form comes first, then the buttons.
- The success message sits in a `role="status"` region with a lucide `CheckCircle` icon. A whole-form failure sits in a `role="alert"` region in the `danger` color and includes a `mailto` link to the Owner's email.
- One new color Token, `danger` (#F87171), is added to the theme for error text and the border of a wrong field. There is no success color.

### Server Action and the form contract

- One Server Action takes the previous state and the form data, and returns a result the form renders. Its shape:
  - `idle` — nothing sent yet
  - `invalid` — per-field error messages plus the values the Visitor typed, so the form can refill them
  - `success`
  - `rate-limited`
  - `failed`
- Processing order:
  1. Honeypot filled → return `success`. Save nothing, send nothing, record no attempt.
  2. Validate with the single Zod schema → if invalid, return `invalid`.
  3. Hash the request IP with SHA-256 and a secret salt. Record the attempt and get the count for the last hour. If the count is over 3, return `rate-limited`.
  4. Save the Message. If saving fails, return `failed`.
  5. Notify the Owner. If this fails, log the error and still return `success`.
- Validation runs after the honeypot check and before the rate limit. A Visitor fixing typos therefore doesn't use up attempts, while a real send that gets saved does.
- Zod rules (every string trimmed):
  - name: 1–100 characters
  - email: valid format, at most 254 characters
  - message: 10–2,000 characters
  - consent: must be checked
  - The error messages are the ones in BRIEF §7.1.
- The IP comes from the request headers (the first address in the forwarded-for header on Vercel). If no IP is available, use a fixed fallback key so the limit still applies.
- The success text and the too-many-messages text are Placeholders until the Owner fills them in (BRIEF §7.1).

### Message store (database module)

- This is a deep module with a small interface. The Server Action never sees Drizzle or SQL. Two operations:
  - **record attempt (ip hash) → count in the last hour.** Deletes attempts older than one hour, inserts this one, and returns how many attempts from that hash are left within the hour, including this one. One round trip if practical.
  - **save Message (name, email, message) → saved.** Writes a row with consent set to true and the time set by the database.
- Schema (Postgres via Drizzle):
  - `messages`: `id` (uuid or identity, primary key), `name` (text), `email` (text), `message` (text), `consent` (boolean, not null), `created_at` (timestamptz, default now)
  - `submission_attempts`: `ip_hash` (text), `created_at` (timestamptz, default now), with an index on (`ip_hash`, `created_at`)
- Row Level Security is enabled on both tables with no policies. The app connects as the database owner through the server-only connection string, so Supabase's public API can't read or write these tables.
- Migrations are generated with drizzle-kit and committed. The Owner applies them by hand: dev first, then prod before merging. Never use `push`.
- There are two Supabase projects: `portfolio-dev` (local and Preview) and `portfolio-prod` (Production).

### Owner notifier (email module)

- One operation: **notify Owner (Message)**. It sends through Resend from the Resend onboarding sender to the address in `CONTACT_TO_EMAIL`, with reply-to set to the Visitor's email. The subject and body include the Visitor's name, email and Message as plain text, and nothing from the Visitor is rendered as HTML.
- It throws on failure. The Server Action decides what failure means.

### Configuration

- Server-only env vars: `DATABASE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `IP_HASH_SALT`. None has the `NEXT_PUBLIC_` prefix. Each Vercel environment (Development, Preview, Production) gets its own values. No `.env` file is committed. An example env file listing the names without values may be committed. `MIGRATION_DATABASE_URL` (Supabase Session pooler, port 5432) is used only by `drizzle-kit migrate` on the Owner's machine and is not set in Vercel. The app's `DATABASE_URL` uses the Transaction pooler (port 6543) with prepared statements off.

### Privacy page

- A static, indexable page at `/privacy`, built from the existing page shell. It is not a Section and has no Navbar link. The Contact form's consent label links to it.
- It must cover: what is collected, the purpose, the processors, 12-month retention, the 1-hour hashed IP, and how to ask for access or deletion (by email). The wording and the Supabase region are Placeholders until the Owner supplies them.

### Title flip

- This is the last ticket of v1.1, and it is blocked on a real Message having been received in production.
- It changes the role in the site content (which drives the Hero and the page metadata), About paragraphs 1 and 3, the Skills list, and the portfolio Project's description and Stack, all in one diff. The new copy comes from the Owner (BRIEF §5.1 and §6 Placeholders).

## Testing Decisions

- A good test drives the app the way a Visitor does and checks only what they can see or what leaves the system: rendered text, roles, links, and calls made to the external boundaries. It doesn't check component internals, Zod internals, Tailwind classes or SQL.
- **Seam A (existing, extended): render the home page.** This is the one seam for the Contact form. Render the home page, fill in the Contact form, submit it, and check the result. The real Server Action and the real Zod schema run. Only three external boundaries are mocked with `vi.mock`:
  - the message store (record attempt, save Message)
  - the owner notifier
  - the request headers (to supply a fake IP)
- Cases through Seam A:
  - the form has labelled Name, Email and Message fields and a consent checkbox whose label links to `/privacy`
  - the `mailto` link and the Resume and GitHub links are still in the Contact Section
  - each invalid field shows its own error message, and the typed values are kept
  - an unchecked consent box shows the consent error, and the store is not called
  - a valid send shows the success message, saves the trimmed values once, and notifies the Owner once with the same Message
  - a filled honeypot shows success, and neither the store nor the notifier is called
  - when the store reports more than 3 attempts, the rate-limited message and `mailto` link appear, and nothing is saved
  - when saving fails, the failure message and `mailto` link appear, and the notifier is not called
  - when notifying fails, the success message still appears
  - the store receives an IP hash, never the raw IP: the value differs from the fake IP and is a 64-character hex string
- **Seam B (existing):** the Project content module. No change, apart from what the Title flip ticket changes in its content.
- **CI output checks** (shell, not Vitest): served by `next start`. They are the v1 rules plus the Privacy page existing.
- **Manual check on a Preview deploy** (written into the ticket as a checklist): the real database row appears in `portfolio-dev`, the real email arrives with the right reply-to, the 4th send within an hour is blocked, and no raw IP is stored anywhere.
- Not tested automatically: the real Drizzle store, the real Resend notifier, the migrations, the redirect page and Vercel settings. These are thin adapters over external services, checked by hand.
- Prior art: the current home page test (Seam A) and the Project content test (Seam B). The form tests extend the home page test style: React Testing Library queries by role and label.

## Out of Scope

- A custom domain, and auto-replies to Visitors (Resend needs a verified domain)
- An Owner admin page for reading or deleting Messages (v2). Automatic deletion after 12 months is in v1.1 (ticket 10, pg_cron)
- CAPTCHA or Turnstile (add only if real spam gets through the honeypot and the rate limit)
- Turning on Cache Components or Partial Prefetching
- Route Handlers, middleware and ISR
- Blog, multiple languages, a dark/light toggle, analytics, CMS
- Legal review of the Privacy page wording (the Owner is responsible; nothing here is legal advice)

## Further Notes

- Decisions and reasons: BRIEF §1, §7.1, §8, §9; DESIGN.md §8 Form controls; ADR-0002 (Move to Vercel); GLOSSARY (Contact form, Message, Privacy page, Title flip).
- New packages will be needed: Drizzle ORM, drizzle-kit, a Postgres driver, Zod and Resend. Per CLAUDE.md, ask the Owner before installing each one.
- Owner-only steps that agents cannot do:
  - create the Vercel project and the two Supabase projects
  - create the Resend account with `phuwanaimark.work@gmail.com`
  - set the env vars in Vercel
  - run migrations
  - change the GitHub Pages source if needed
  - update the URL on the Resume and the GitHub profile after the move
- Placeholders introduced by this spec must be filled in before the matching ticket deploys, because the CI check fails on any `[[TODO`.
