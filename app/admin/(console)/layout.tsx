import type { Metadata } from "next";
import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { adminCopy } from "@/content/admin";
import { requireAdmin } from "@/lib/admin-auth";
import { logoutAdmin } from "@/lib/admin-logout-action";

// Every page in this folder is for the Owner only. "(console)" in the folder
// name is a route group: it groups these files without adding a part to the
// address, so the page is /admin. The login page sits outside the group, so
// the check below never sends the login page to itself.
export const metadata: Metadata = {
  title: adminCopy.homeTitle,
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();
  return (
    <Container>
      <header className="flex items-center justify-between gap-4 border-b border-border py-4">
        <p className="text-body text-text-muted">{adminCopy.headerLabel}</p>
        <form action={logoutAdmin}>
          <Button type="submit" variant="secondary">
            {adminCopy.logout}
          </Button>
        </form>
      </header>
      {children}
    </Container>
  );
}
