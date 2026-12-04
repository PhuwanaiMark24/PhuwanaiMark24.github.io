# Move to Vercel

v1 was a static export on GitHub Pages, which has no server. The Owner is applying for full-stack roles, so v1.1 adds a Contact form that saves each Message to a database and emails the Owner. Every later version also has a backend. GitHub Pages can't run a Server Action, so we move hosting to Vercel. Vercel runs Next.js server code on its free tier, deploys every PR as a Preview, and stores env vars separately for each environment. The other options were a separate backend host (two deploys and CORS for one form) or a third-party form service (no backend to show, so it misses the point of v1.1). For now we use the `*.vercel.app` URL. A custom domain comes later.

The backend stack was decided before this ADR: Supabase Postgres, Drizzle, Zod and Resend. The form posts to a Server Action, not a Route Handler. That keeps it working before JavaScript loads and needs no client `fetch` code.

## Consequences

- `output: 'export'` is removed from `next.config.ts`, and the build no longer writes `out/`. Pages without changing data still render as static. `images: { unoptimized: true }` stays.
- **ADR-0001 is partly superseded.** `cacheComponents` and `partialPrefetching` stay off. They no longer break the build, but v1.1 doesn't need them, and turning them on would change rendering across the whole site in the same diff as the host move. Turning them on later needs its own ticket and ADR.
- The old URL `https://phuwanaimark24.github.io` already appears on the Resume and on job applications. GitHub Pages now serves only a redirect (`index.html` + `404.html`) to the Vercel URL, so those links keep working.
- Vercel deploys through its Git integration, and GitHub Actions stays the quality gate (lint, test, build, page checks). Production deploys wait for the GitHub checks. `scripts/check-output.sh` used to scan `out/`. It now checks pages served by `next start`.
- Two Supabase projects, dev and prod, keep test Messages out of real personal data. The Owner applies migrations by hand, because a migration on prod is hard to reverse.
- The site now stores personal data, so PDPA applies. This brings a Privacy page, a required consent checkbox, a 12-month retention period, and IPs kept only as salted hashes for at most 1 hour.
- Without a verified domain, Resend can only send to the Owner's own address. Auto-replies to Visitors wait for a custom domain.
