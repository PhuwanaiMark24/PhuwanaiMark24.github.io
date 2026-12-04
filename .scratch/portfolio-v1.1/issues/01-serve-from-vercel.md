# 01: Serve the site from Vercel

**What to build:** The site a Visitor sees today runs on Vercel at the `*.vercel.app` URL, unchanged. Static export is removed, but every page that is static now stays static. A push to `main` deploys to Production only after the GitHub checks pass. Every PR gets a Preview deploy. The CI page checks no longer scan the export folder. They start the production server and fetch the pages over HTTP, with the same v1 rules: no `[[TODO`, the Resume exists, the home page is indexable, and the Styleguide is noindex. Cache Components and Partial Prefetching stay off (ADR-0001, ADR-0002). Image optimization stays off.

The GitHub Pages deploy keeps running until ticket 02 replaces it with a redirect, so the old URL never breaks in between.

Spec: `.scratch/portfolio-v1.1/spec.md` (Hosting and build). ADR-0002.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Static export setting removed. `npm run build` passes and reports the home page and the Styleguide as static.
- [ ] Page checks run against `next start` over HTTP. Each v1 rule is verified to fail on bad input and pass on good input.
- [ ] The server started for the checks is always stopped, even when a check fails.
- [ ] The GitHub Pages deploy still works until ticket 02. Note: it no longer has an export folder to upload, so decide with the Owner whether to keep a last static build or pause Pages until 02.
- [ ] Find out whether Vercel can still make Production deploys wait for GitHub checks, and how to set it up. Otherwise, document branch protection on `main` as the fallback.
- [ ] Owner steps documented (README "Deploy" and in the ticket comment): create the Vercel project from this repo, turn on waiting for checks, note the `*.vercel.app` URL in BRIEF §8.
- [ ] Every mention of the export folder removed from `.gitignore`, scripts and docs, except where 02 still needs one.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of what changes when there is a server, and how to read a failed check.
