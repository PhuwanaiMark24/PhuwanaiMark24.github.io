# v2.1.0 release: the /admin page

Spec: `docs/adr/0003-admin-auth.md`. Tickets 04 to 11 in `.scratch/v3-house/issues/`. No secret value belongs in this file, in a commit, or in a chat. Only names.

## 1. What this release adds

- `/admin/login`: one password (the Owner's), checked with scrypt. Not linked from anywhere, `noindex`, works without JavaScript.
- A signed cookie that lasts 8 hours (`httpOnly`, `sameSite strict`, path `/admin`, `secure` in production). No middleware, no Route Handler.
- `requireAdmin()` in the `/admin` layout, in the page, and first in every admin action.
- At most 5 wrong passwords per hour for one IP. The IP is stored only as a salted hash in `admin_login_attempts`, about one hour, and a scheduled job deletes the rest every 5 minutes.
- `/admin`: the Messages from the Contact form, newest first (at most 200). Delete asks for a confirm step that says it is permanent. Log out clears the cookie.
- `scripts/check-output.sh` also checks that `/admin/login` is `noindex` and that `/admin` shows nothing without a session (no cookie, and a made-up cookie).

Not in this release: changing the password inside the site, more than one user, Quotes.

## 2. Pull requests, in this order

1. Ticket 04 (session value), 05 (password check), 07 (rate limit), 08 (login), 09 (`requireAdmin` and logout): merged.
2. Ticket 10 (list and delete) and ticket 11 (this file and the checks): merge after CI is green.
3. Ticket 06 (the `admin_login_attempts` table and its cleanup job): merge only after `migrate` has run on dev, and then on prod. Until then the login on Production refuses everyone ("The login is not available right now"). That is safe, and it is not a bug.

## 3. Owner steps

Nothing in this list needs a value pasted in a chat.

### 3.1 Before anything else

- [ ] Supabase has at most 2 active projects on the free plan. Decide what to do with the third (pause `website-kit`, or move to Pro) before migrating, so `portfolio-dev` and `portfolio-prod` both stay active.
- [ ] Decide whether the Privacy page (`content/privacy.ts`, yours to write) should mention the hashed IP kept for the admin login. It is a new use of the same kind of data. This is not legal advice.

### 3.2 Make the two secrets (on your machine only)

- [ ] Password: run `node scripts/make-admin-hash.mjs`. It asks twice (the typing is hidden) and prints one line `ADMIN_PASSWORD_HASH=...`. Use a long random password. Put the line in `.env.local` only. If the hidden typing does not work in your terminal, tell Claude. Do not paste the line or the password anywhere else.
- [ ] Cookie signing key: run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and put the result in `.env.local` as `SESSION_SECRET=...`.
- [ ] `.env.local` also needs `IP_HASH_SALT` (already there for the Contact form).

### 3.3 Migrate dev

- [ ] Check that `MIGRATION_DATABASE_URL` in `.env.local` points at `portfolio-dev` (look at the project name in Supabase, do not paste the value).
- [ ] From the branch of ticket 06 (or `main` after it is merged), run `npx drizzle-kit migrate`. Never `push`.
- [ ] In the Supabase SQL editor of `portfolio-dev`, run:
  - `select relname, relrowsecurity from pg_class where relname = 'admin_login_attempts';` and expect `true`.
  - `select jobname, schedule from cron.job order by jobname;` and expect `delete-expired-admin-login-attempts` next to the three older jobs.

### 3.4 Try it on your own machine (uses the dev database)

- [ ] `npm run dev`, open `/admin/login`. A wrong password shows "That password is not right." and nothing else.
- [ ] The real password goes to `/admin`. A Contact form Message sent from the home page shows up in the list, newest first.
- [ ] Open Delete on that Message, read the warning, delete it. The list refreshes without it.
- [ ] Log out. `/admin` now sends you back to `/admin/login`.
- [ ] Five wrong passwords in a row show "Too many wrong tries". To try again on dev, in the dev SQL editor run `delete from admin_login_attempts;` (dev only, never on prod).

### 3.5 Vercel settings

- [ ] Add `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` for Preview and for Production (Settings, Environment Variables). Mark them Sensitive. Use a different `SESSION_SECRET` for each environment.
- [ ] Preview must use `portfolio-dev`, Production `portfolio-prod` (unchanged from the Contact form).
- [ ] An environment variable only reaches a deployment built after you add it. Redeploy after adding.

### 3.6 Try it on a Preview (ticket 11 criterion)

- [ ] Open the Preview URL of the ticket 10 or 11 PR. Log in, send a test Contact form Message, see it in `/admin`, delete it, log out.
- [ ] Optional: `bash scripts/check-output.sh <the Preview URL>` from Git Bash or WSL. If Vercel asks for a Vercel sign-in on Previews, the check cannot run there.

### 3.7 Production

- [ ] Set `MIGRATION_DATABASE_URL` to `portfolio-prod` (check the project name, never paste the value) and run `npx drizzle-kit migrate` yourself. Run the two SQL checks from 3.3 in the prod SQL editor.
- [ ] Merge the ticket 06 PR. Redeploy Production if the settings were added after the last deploy.
- [ ] On the Production URL: log in, check the list, log out. If you send a test Message to look at it, delete it afterwards.
- [ ] CI is green on `main`, including the page checks.

### 3.8 Tag

- [ ] On `main`, after everything above: `git tag v2.1.0` then `git push origin v2.1.0`. A GitHub Release is optional.

## 4. If something goes wrong

- The login says "not available right now": a setting is missing (`ADMIN_PASSWORD_HASH`, `SESSION_SECRET` or `IP_HASH_SALT`) or the database cannot be reached. The Vercel logs say which setting by name, never its value.
- The password may have leaked: make a new hash, set it in Vercel and `.env.local`, and change `SESSION_SECRET` at the same time. Redeploy. Every old session stops working at once.
- The cookie cannot be stolen by page scripts (`httpOnly`), but anyone with the password can log in. That is why the password should be long and random.
