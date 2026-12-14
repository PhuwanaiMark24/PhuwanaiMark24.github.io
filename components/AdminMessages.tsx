import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { adminCopy } from "@/content/admin";
import { deleteMessageAction } from "@/lib/admin-messages-action";
import type { StoredMessage } from "@/lib/db";

// The Owner reads the time in Bangkok, wherever the server runs.
const sentFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

// The list of Messages on /admin, in the order given (newest first). A Server
// Component: it only shows data, so it needs no state and sends no JavaScript.
// React puts every value in as text, never as HTML, so a Message that holds
// <script> is shown as those letters and does not run.
export default function AdminMessages({
  messages,
}: {
  messages: StoredMessage[];
}) {
  return (
    <ul className="flex flex-col gap-4">
      {messages.map((item) => (
        <li key={item.id}>
          <Card>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <p className="break-words text-body font-semibold text-text">
                {item.name}
              </p>
              <time
                dateTime={item.createdAt.toISOString()}
                className="text-small text-text-muted"
              >
                {sentFormat.format(item.createdAt)}
              </time>
            </div>
            <p className="mt-1 break-all text-small text-text-muted">
              {item.email}
            </p>
            <p className="mt-4 whitespace-pre-wrap break-words text-body text-text">
              {item.message}
            </p>
            {/* A <details> is the confirm step: it needs no JavaScript, opens
                with the keyboard, and the real delete button only appears
                after the Owner has opened it and read the warning. */}
            <details className="mt-4">
              <summary className="cursor-pointer text-small text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {adminCopy.deleteSummary}
                <span className="sr-only"> the message from {item.name}</span>
              </summary>
              <form action={deleteMessageAction} className="mt-3 flex flex-col gap-3">
                <input type="hidden" name="id" value={item.id} />
                <p className="text-small text-text">{adminCopy.deleteWarning}</p>
                <div>
                  <Button type="submit" variant="secondary">
                    {adminCopy.deleteConfirm}
                  </Button>
                </div>
              </form>
            </details>
          </Card>
        </li>
      ))}
    </ul>
  );
}
