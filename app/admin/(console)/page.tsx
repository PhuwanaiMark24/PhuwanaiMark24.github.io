import AdminMessages from "@/components/AdminMessages";
import { adminCopy } from "@/content/admin";
import { requireAdmin } from "@/lib/admin-auth";
import { listMessages, type StoredMessage } from "@/lib/db";
import { describeError } from "@/lib/describe-error";

// /admin: the Messages from the Contact form. The layout already checked the
// session, but a layout does not run again when moving between pages, so the
// page checks too (ADR-0003). `searchParams` is the part of the address after
// "?" (Next gives it as a Promise): "?error=delete" means a delete just failed.
export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const { error } = await searchParams;

  // null means the database could not be read, which is not the same as an
  // empty list: the Owner must not read "No messages" when they could not look.
  let messages: StoredMessage[] | null = null;
  try {
    messages = await listMessages();
  } catch (loadError) {
    console.error(`Loading the messages failed: ${describeError(loadError)}`);
  }

  return (
    <main className="py-12">
      <h1 className="text-h1">{adminCopy.homeTitle}</h1>
      <p className="mt-4 max-w-prose text-body text-text-muted">
        {adminCopy.homeIntro}
      </p>
      {error === "delete" && (
        <p role="alert" className="mt-6 text-body text-danger">
          {adminCopy.deleteFailed}
        </p>
      )}
      <div className="mt-8">
        {messages === null ? (
          <p role="alert" className="text-body text-danger">
            {adminCopy.loadFailed}
          </p>
        ) : messages.length === 0 ? (
          <p className="text-body text-text-muted">{adminCopy.empty}</p>
        ) : (
          <AdminMessages messages={messages} />
        )}
      </div>
    </main>
  );
}
