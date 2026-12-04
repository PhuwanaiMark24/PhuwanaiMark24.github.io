# 07: Title flip

**What to build:** The Owner's displayed role changes from Frontend Developer to Full-stack Developer everywhere on the site at once, in one diff. That covers the site content (which drives the Hero and the page metadata), About paragraphs 1 and 3, the Skills list, and the portfolio Project's description and Stack. All new copy comes from the Owner (Placeholders in BRIEF §5.1 and §6). None of it is written by an agent.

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
- [ ] No "Frontend Developer" or "frontend developer" text is left on the live site.
- [ ] Existing Seam A and Seam B tests are updated only where they assert the old copy.
- [ ] BRIEF §1, §2, §5.1 and §6 are updated to the new copy, with their "use at Title flip" notes removed. The GLOSSARY intro line is updated.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of where the role text comes from and why one content change updates the Hero and the metadata together.
