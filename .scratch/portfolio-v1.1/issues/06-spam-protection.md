# 06: Spam protection: honeypot + 3 per hour

**What to build:**
- **Honeypot:** a bot that fills in the hidden honeypot field (`website`) sees the success message, but nothing is saved, nothing is sent, and no attempt is recorded.
- **Rate limit:** a Visitor who sends a 4th valid Message from the same IP within one hour sees the too-many-messages message with the `mailto` link, and nothing is saved or sent.
- **Validation errors don't count:** sends that fail validation don't use up attempts.
- **IPs are hashed:** the IP is never stored in readable form, only as a salted SHA-256 hash in `submission_attempts`. Hashes older than one hour are deleted whenever someone sends.
- **Screen readers:** a screen reader user never hears the honeypot field.

This adds steps 1 and 3 of the Server Action's processing order, the message store's **record attempt** operation, and the `submission_attempts` table with its migration (RLS on, no policies).

**This ticket closes the integration branch.** When 04, 05 and 06 are all merged into it:
- the full manual checklist passes on its Preview
- the Owner runs the migrations on `portfolio-prod`
- the integration branch merges into `main` in one go

Owner steps: set `IP_HASH_SALT` for each Vercel environment.

Spec: Server Action (steps 1 and 3), Message store (record attempt), Testing Decisions. DESIGN.md §8 (Honeypot). BRIEF §7.1.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Seam A test: a filled honeypot shows success, and neither the store nor the notifier is called.
- [ ] Seam A test: when the store reports more than 3 attempts, the too-many-messages message and the `mailto` link appear, and nothing is saved or sent.
- [ ] Seam A test: an invalid send records no attempt.
- [ ] Seam A test: the store receives an IP hash that differs from the fake IP and is a 64-character hex string.
- [ ] A missing IP falls back to a fixed key, so the limit still applies.
- [ ] The honeypot is hidden as DESIGN.md §8 says: off-screen and `aria-hidden`, with `tabIndex -1` and `autoComplete off`. It is not `type="hidden"` and not `display: none`.
- [ ] The migration SQL is committed and creates `submission_attempts` with an index on (`ip_hash`, `created_at`) and RLS on.
- [ ] The too-many-messages text is a Placeholder until the Owner supplies it.
- [ ] Manual checklist on the integration branch's Preview (after 04 and 05 are in):
  - a real Message is saved in `portfolio-dev`
  - the email arrives, with the right reply-to
  - the 4th send within an hour is blocked
  - a filled honeypot (set through dev tools) saves nothing
  - no raw IP appears in any table
- [ ] Owner merges the integration branch into `main` after running the prod migrations.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of the honeypot, the hashing, and why validation runs before the rate limit.
