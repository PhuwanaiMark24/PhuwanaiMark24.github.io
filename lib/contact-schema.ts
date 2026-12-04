import { z } from "zod";

// The single Zod schema for the Contact form (BRIEF §7.1). The Server Action
// uses it for the server check and for the per-field error messages.
// Every string is trimmed before the length checks.
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(100, "Please enter your name."),
  email: z
    .string()
    .trim()
    .pipe(
      z
        .email("Please enter a valid email.")
        .max(254, "Please enter a valid email."),
    ),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(2000, "Please keep it under 2,000 characters."),
  // Checked on the server too: a request sent without the form must not skip it.
  consent: z.literal(true, "Please agree to the privacy policy to send."),
});

// What the form sends, before checking. consent is a plain boolean here;
// the schema only accepts true.
export type ContactValues = {
  name: string;
  email: string;
  message: string;
  consent: boolean;
};

// One message per field, e.g. { email: "Please enter a valid email." }.
export type ContactFieldErrors = Partial<Record<keyof ContactValues, string>>;
