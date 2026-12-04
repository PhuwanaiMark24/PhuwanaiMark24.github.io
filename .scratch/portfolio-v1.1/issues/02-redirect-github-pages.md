# 02: Redirect GitHub Pages to Vercel

**What to build:** A Recruiter who opens `https://phuwanaimark24.github.io`, or any path on it (for example `/resume.pdf` or `/#projects`), lands on the same place on the Vercel URL. GitHub Pages no longer builds the Next.js app. Its job deploys only a tiny redirect folder: a home page and a 404 page, each with a meta refresh and a canonical link to the Vercel URL. The 404 page keeps the path and the hash. The redirect pages need no JavaScript for the basic redirect.

Spec: Hosting and build. ADR-0002 (Consequences: old URL).

**Blocked by:** 01 (the Vercel URL must exist)

**Status:** ready-for-agent

- [ ] The old home URL redirects to the Vercel home page.
- [ ] An old deep path (e.g. `/resume.pdf`) redirects to the same path on Vercel. If keeping the path needs a small script, the meta refresh still sends the Visitor to the Vercel home page.
- [ ] The redirect pages are noindex and have a canonical link to Vercel, so search engines move to the new URL.
- [ ] The Pages job runs only on `main` and only after the CI checks pass, like before.
- [ ] Owner steps documented: after this merges, update the URL in the Resume, the GitHub profile and README.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of how a meta refresh and a 404 page redirect work on GitHub Pages.
