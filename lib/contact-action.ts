"use server";

import { z } from "zod";
import {
  contactSchema,
  type ContactFieldErrors,
  type ContactValues,
} from "@/lib/contact-schema";
import { recordAttempt, saveMessage } from "@/lib/db";
import { describeError } from "@/lib/describe-error";
import { notifyOwner } from "@/lib/email";
import { hashIp, requestIp } from "@/lib/ip-hash";

// What the Contact form shows after each send (spec: the form contract).
export type ContactState =
  | { status: "idle" }
  | { status: "invalid"; errors: ContactFieldErrors; values: ContactValues }
  | { status: "success" }
  | { status: "rate-limited" }
  | { status: "failed" };

// BRIEF §7.1: at most 3 sends per IP per hour.
const MAX_SENDS_PER_HOUR = 3;

// FormData values are untrusted: a missing field becomes "".
function text(formData: FormData, field: string) {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

// The Server Action behind the Contact form, used with useActionState.
// Processing order (spec): 1 honeypot → 2 validate → 3 rate limit →
// 4 save → 5 notify.
export async function sendMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  // 1. Honeypot: people never see the `website` field, so a value means a
  // bot. Answer "success" so it doesn't retry; save, send and count nothing.
  if (text(formData, "website") !== "") {
    return { status: "success" };
  }

  const values: ContactValues = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    message: text(formData, "message"),
    // A checked checkbox sends "on"; an unchecked one sends nothing.
    consent: formData.get("consent") === "on",
  };

  // 2. Validate on the server, before the rate limit, so fixing a typo does
  // not use up an attempt. Send back what was typed so the form refills.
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

  // 3. Rate limit. Without the salt the IP can't be hashed safely, so stop
  // here (save nothing) instead of hashing with an empty salt.
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    console.error("Rate limit check failed: IP_HASH_SALT is not set.");
    return { status: "failed" };
  }
  let sendsThisHour: number;
  try {
    sendsThisHour = await recordAttempt(hashIp(await requestIp(), salt));
  } catch (error) {
    console.error(`Recording an attempt failed: ${describeError(error)}`);
    return { status: "failed" };
  }
  if (sendsThisHour > MAX_SENDS_PER_HOUR) {
    return { status: "rate-limited" };
  }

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
