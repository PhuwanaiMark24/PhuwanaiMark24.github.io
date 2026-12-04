"use server";

import { z } from "zod";
import {
  contactSchema,
  type ContactFieldErrors,
  type ContactValues,
} from "@/lib/contact-schema";
import { saveMessage } from "@/lib/db";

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

// The Server Action behind the Contact form, used with useActionState.
// Processing order (spec): 1 honeypot → 2 validate → 3 rate limit →
// 4 save → 5 notify. Steps 1 and 3 come in ticket 06, step 5 in ticket 05.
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
    // Shows up in Vercel logs. Logs the error only, never the Visitor's data.
    console.error("Saving a Message failed:", error);
    return { status: "failed" };
  }

  // 5. Notify the Owner (ticket 05).

  return { status: "success" };
}
