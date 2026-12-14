import type { Metadata } from "next";
import AdminLoginForm from "@/components/AdminLoginForm";
import Container from "@/components/ui/Container";
import { adminCopy } from "@/content/admin";

// The /admin login page (ADR-0003). Not linked from anywhere, and kept out of
// search results.
export const metadata: Metadata = {
  title: adminCopy.loginTitle,
  robots: { index: false, follow: false },
};

export default function AdminLogin() {
  return (
    <main>
      <Container>
        <div className="max-w-prose py-12 md:py-24">
          <h1 className="text-h1">{adminCopy.loginTitle}</h1>
          <p className="mt-4 text-body text-text-muted">{adminCopy.loginIntro}</p>
          <div className="mt-8 max-w-sm">
            <AdminLoginForm />
          </div>
        </div>
      </Container>
    </main>
  );
}
