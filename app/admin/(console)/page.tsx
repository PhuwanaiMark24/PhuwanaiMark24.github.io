import { adminCopy } from "@/content/admin";
import { requireAdmin } from "@/lib/admin-auth";

// /admin. The layout already checked the session, but a layout does not run
// again when moving between pages, so the page checks too (ADR-0003).
export default async function AdminHome() {
  await requireAdmin();
  return (
    <main className="py-12">
      <h1 className="text-h1">{adminCopy.homeTitle}</h1>
      <p className="mt-4 max-w-prose text-body text-text-muted">
        {adminCopy.homeIntro}
      </p>
    </main>
  );
}
