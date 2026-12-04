# 08: Keep Supabase prod awake

**What to build:** The Contact form keeps working even when nobody has sent a Message for weeks. First, check Supabase's own docs or pricing page (current at the time of the ticket) to find out whether free-tier projects are paused when they're inactive, and after how long. Record the answer and its source link in this ticket.

- **If they are paused:** a scheduled GitHub Actions workflow runs a tiny read-only query (e.g. `SELECT 1`) against `portfolio-prod` once a week, well inside the pause window. It can also be run by hand. The database connection string lives only in GitHub Secrets, and is never echoed, printed or written to the log (masked, no `set -x`, no connection string in error output). The workflow asks for the smallest permissions it needs.
- **If they are not paused:** close this ticket as `wontfix` with the reason and the source link. No workflow is added.

Spec: Further Notes (Owner steps). CLAUDE.md "Secrets".

**Blocked by:** 04 (`portfolio-prod` exists)

**Status:** ready-for-agent

- [ ] The pause policy is found from a primary Supabase source, with the link and the date checked recorded in Comments.
- [ ] Either a weekly scheduled workflow with manual trigger, or the ticket closed as `wontfix` with the reason.
- [ ] (If a workflow) the query is read-only and touches no Message data.
- [ ] (If a workflow) the secret is only in GitHub Secrets. A test run's log shows no connection string, host or password.
- [ ] (If a workflow) a failure makes the workflow run fail visibly, so the Owner gets GitHub's failure email.
- [ ] (If a workflow) Owner step documented: add the secret in repo Settings → Secrets.
- [ ] (If a workflow) it adds no npm package. A Postgres client from the runner is fine, if available.
- [ ] Explanation (in Thai) of scheduled workflows and how secrets are masked in logs.
