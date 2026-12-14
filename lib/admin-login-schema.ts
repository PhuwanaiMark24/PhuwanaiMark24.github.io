import { z } from "zod";

// The single Zod schema for the /admin login form (ADR-0003): one password
// field. Every way a password can be wrong gives the same message, so the
// answer never tells a stranger anything (empty, too long, wrong: all alike).
export const ADMIN_LOGIN_ERROR = "That password is not right.";

// Longer than any real password. The cap also stops someone from sending a
// huge text to make the server spend time hashing it.
export const MAX_PASSWORD_LENGTH = 200;

export const adminLoginSchema = z.object({
  // Not trimmed: a space can be a real part of a password.
  password: z
    .string(ADMIN_LOGIN_ERROR)
    .min(1, ADMIN_LOGIN_ERROR)
    .max(MAX_PASSWORD_LENGTH, ADMIN_LOGIN_ERROR),
});

export type AdminLoginValues = z.infer<typeof adminLoginSchema>;
