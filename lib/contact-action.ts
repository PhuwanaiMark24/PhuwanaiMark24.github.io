"use server";

import { z } from "zod";
import {
  contactSchema,
  type ContactFieldErrors,
  type ContactValues,
} from "@/lib/contact-schema";
import { saveMessage } from "@/lib/db";
import { notifyOwner } from "@/lib/email";

// What the Contact form shows after each send (spec: the form contract).
// Ticket 06 adds "rate-limited".
export type ContactState =
  | { status: "idle" }
  | { status: "invalid"; errors: ContactFieldErrors; values: ContactValues }
  | { status: "success" }
  | { status: "failed" };

// FormData values are untrusted: a missing field becomes "".
function text(formData: FormData, field: string) {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

// What to log about a failure: the error's name and code only, e.g.
// "DrizzleQueryError (ECONNREFUSED)". Error messages can repeat the Visitor's
// name, email or Message (Drizzle puts the query parameters in its message),
// and logs must not hold the Visitor's data.
function describeError(error: unknown) {
  if (!(error instanceof Error)) {
    return "unknown error";
  }
  const source = error.cause instanceof Error ? error.cause : error;
  const code = "code" in source ? String(source.code) : "";
  return code ? `${error.name} (${code})` : error.name;
}

// The Server Action behind the Contact form, used with useActionState.
// Processing order (spec): 1 honeypot → 2 validate → 3 rate limit →
// 4 save → 5 notify. Steps 1 and 3 come in ticket 06.
export async function sendMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const values: ContactValues = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    message: text(formData, "message"),
    // A checked checkbox sends "on"; an unchecked one sends nothing.
    consent: formData.get("consent") === "on",
  };

  // 1. Honeypot (ticket 06).

  // 2. Validate on the server. Send back what was typed so the form refills.
  const result = contactSchema.safeParse(values);
  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    const errors: ContactFieldErrors = {
      name: fieldErrors.name?.[0],
      email: fieldErrors.email?.[0],
      message: fieldErrors.message?.[0],
      consent: fieldErrors.consent?.[0],
    };
    return { status: "invalid", errors, values };
  }

  // 3. Rate limit (ticket 06).

  // 4. Save. The database is the main store, so a failure here is a failure.
  const { name, email, message } = result.data;
  try {
    await saveMessage({ name, email, message });
  } catch (error) {
    // Shows up in Vercel logs.
    console.error(`Saving a Message failed: ${describeError(error)}`);
    return { status: "failed" };
  }

  // 5. Notify the Owner. The Message is already saved, so the database has it
  // even if the email fails: log the failure and still report success.
  try {
    await notifyOwner({ name, email, message });
  } catch (error) {
    console.error(`Notifying the Owner failed: ${describeError(error)}`);
  }

  return { status: "success" };
}
