import { Resend } from "resend";
import type { NewMessage } from "@/lib/db";

// The owner notifier (spec: Owner notifier). One operation: tell the Owner a
// Message arrived. The Server Action decides what a failure means.
// Tests mock this module, so no test sends a real email.

// Resend's test sender. It works without a verified domain, but Resend then
// only delivers to the address the Resend account was created with, so
// CONTACT_TO_EMAIL must be that address (BRIEF §7.1, §9).
const FROM = "onboarding@resend.dev";

// Visitor text that goes into a header (subject, reply-to) must stay on one
// line: a line break there could start a new header (header injection).
function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

// Sends one plain-text email to the Owner, with reply-to set to the Visitor so
// Reply in Gmail answers them. Nothing the Visitor typed is sent as HTML.
// Throws if the email is not accepted.
export async function notifyOwner(message: NewMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    throw new Error("RESEND_API_KEY or CONTACT_TO_EMAIL is not set.");
  }

  const name = oneLine(message.name);
  const email = oneLine(message.email);

  const resend = new Resend(apiKey);
  // The SDK returns { data, error } instead of throwing.
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    replyTo: email,
    subject: `New message from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\n${message.message}`,
  });

  if (error) {
    // Only the error's name (e.g. "validation_error"): its message can repeat
    // the addresses, and logs must not hold the Visitor's data.
    throw new Error(`Resend did not accept the email: ${error.name}`);
  }
}
