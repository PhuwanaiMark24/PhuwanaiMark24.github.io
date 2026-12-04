# 07: Title flip

**What to build:** The Owner's displayed role changes from Frontend Developer to Full-stack Developer everywhere on the site at once, in one diff. That covers the site content (which drives the Hero and the page metadata), About paragraphs 1 and 3, the Skills list, and the portfolio Project's description and Stack. All new copy comes from the Owner (Placeholders in BRIEF §5.1 and §6). None of it is written by an agent.

**Skills and Stack (Owner decision, 2026-12-04):** the Skills list in About and the portfolio Project's Stack also show the backend and tooling this site now uses. These item names come from the Owner and can be used as-is:

- Backend: Server Actions, PostgreSQL, Supabase, Drizzle, Zod, Resend
- Tools: Vitest, GitHub Actions, Vercel

Keep the existing items (HTML/CSS, JavaScript, React, Next.js, Tailwind CSS, Claude Code in Skills; Next.js, TypeScript, Tailwind CSS in Stack) and add the new ones after them in the order above, unless the Owner gives another order. Skills and Stack stay separate lists (spec: user story 48), and both stay plain Tags: no grouping headings and no new layout in this ticket.

Any text that describes a skill or the stack (a sentence in About, the Project description, a label or caption) is the Owner's copy. Use Placeholders such as `[[TODO: About paragraph 1 — describe the backend skills]]` and `[[TODO: Project description — mention the Contact form backend]]`. Never write it yourself.

Spec: Title flip. GLOSSARY: Title flip. BRIEF §1.

**Blocked by:**
- 02
- 05
- 06 (the integration branch has been merged into `main`)
- A real Message received through the Contact form in Production
- The Owner's new copy

**Status:** needs-info (waiting for the Owner's copy and a real Message in Production)

- [ ] The Owner confirms a real Message arrived in Production (saved and emailed).
- [ ] The role, About paragraphs 1 and 3, Skills, and the Project description and Stack all use the Owner's new copy.
- [ ] Skills and the portfolio Project's Stack include Server Actions, PostgreSQL, Supabase, Drizzle, Zod, Resend, Vitest, GitHub Actions and Vercel, after the existing items. Seam A (Skill Tags in order) and Seam B tests pass with the new lists.
- [ ] Every sentence that describes these skills or the stack is the Owner's text. None is written by an agent, and no `[[TODO` is left on the live site (the page check fails otherwise).
- [ ] No "Frontend Developer" or "frontend developer" text is left on the live site.
- [ ] Existing Seam A and Seam B tests are updated only where they assert the old copy.
- [ ] BRIEF §1, §2, §5.1 and §6 are updated to the new copy, with their "use at Title flip" notes removed. The GLOSSARY intro line is updated.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of where the role text comes from and why one content change updates the Hero and the metadata together.
