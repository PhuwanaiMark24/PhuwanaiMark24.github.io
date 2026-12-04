# 09: Page check also finds Placeholders in the client bundle

**What to build:** `scripts/check-output.sh` fails when a `[[TODO` Placeholder is in any built file under `.next/static`, not only in the HTML it fetches. Today it only reads the HTML of `/`, `/styleguide` and `/privacy`. Text that a Client Component shows only after an interaction is not in that HTML. It lives in the JavaScript chunks. For example, the Contact form's success message (`content/contact.ts`) only appears after a send, so a Placeholder there passes the check and could reach the live site.

Found during ticket 04: after `npm run build`, the success Placeholder was in `.next/static/chunks/*.js` while the page check reported only the one on `/privacy`.

Notes:
- The new check reads files on disk, so it needs a local build (`.next/`). When the script is given a URL (checking a running site such as a Preview), there is no `.next/` to scan. Decide and document what happens then (e.g. skip this check with a clear message).
- The error message names each file that has a Placeholder, using the same `::error::` style as the other checks.
- Placeholders in source files that never reach the build (e.g. comments) must not fail the check. Only built output counts.
- No new npm package. `grep` is enough.

Spec: Hosting and build (page checks), user story 50. GLOSSARY: Placeholder.

**Blocked by:** 04 (the Contact form's client-only text exists)

**Status:** ready-for-agent

- [ ] After a build with a `[[TODO` in client-only text, `bash scripts/check-output.sh` fails and names the file.
- [ ] After a build with no Placeholder anywhere, the new check passes.
- [ ] Behaviour with a URL argument (no local build) is decided, implemented and described in the script's usage comment.
- [ ] The CI comment in `.github/workflows/ci.yml` lists the new rule.
- [ ] `npm run lint`, `npm test` and `npm run build` pass locally.
- [ ] Explanation (in Thai) of why client-only text is not in the HTML and where it ends up after the build.
