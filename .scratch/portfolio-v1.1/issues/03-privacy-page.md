# 03: Privacy page

**What to build:** A Visitor can open `/privacy` and read what the Contact form will collect (name, email, Message, consent, time, and a hashed IP kept for at most one hour), why (only to reply), who processes it (Vercel, Supabase, Resend), how long it is kept (12 months), and how to ask for access or deletion (by email to the Owner). The page is static and indexable, uses the existing page shell (Navbar, Footer) and Tokens, has no Navbar link, and is not a Section. CI checks that the page exists.

The wording is the Owner's. Use Placeholders for the copy and the Supabase region (BRIEF §7.1).

⚠️ CI on `main` fails on any `[[TODO`, so **the Owner must write the copy before this merges**. The PR can be opened and reviewed with Placeholders.

Spec: Privacy page. GLOSSARY: Privacy page.

**Blocked by:** 01 (the page check runs against the server started in 01)

**Status:** ready-for-agent

- [ ] `/privacy` renders with one level-1 heading and a sub-heading for each topic in BRIEF §7.1.
- [ ] Indexable, and static in the build output.
- [ ] A Visitor on the Privacy page can get back to the home page. The current Navbar links are bare anchors (`#about`), which go nowhere from `/privacy`. Before coding, propose one option to the Owner: (a) Navbar links become `/#about` etc., which changes the existing Seam A Navbar test, or (b) the Privacy page gets a plain "Back to home" link and no Navbar.
- [ ] A page check fails when `/privacy` is missing, and passes when it is there.
- [ ] Test through a render of the Privacy page: one level-1 heading and every topic heading present (same style as Seam A).
- [ ] Only Tokens used. No new Tokens.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of the new page, its props (if any) and the React concepts used.
