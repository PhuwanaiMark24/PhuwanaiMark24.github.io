"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, adminCookieOptions } from "@/lib/admin-cookie";
import { adminLoginSchema } from "@/lib/admin-login-schema";
import { verifyPassword } from "@/lib/admin-password";
import { checkLoginAllowed, recordFailedLogin } from "@/lib/admin-rate-limit";
import { createSessionValue } from "@/lib/admin-session";
import { describeError } from "@/lib/describe-error";
import { hashIp, requestIp } from "@/lib/ip-hash";

// What the login form shows after each try. A correct password does not come
// back as a state: it sets the cookie and redirects.
export type AdminLoginState =
  | { status: "idle" }
  | { status: "wrong" }
  | { status: "rate-limited" }
  | { status: "failed" };

// The Server Action behind /admin/login, used with useActionState (ADR-0003).
// Processing order: 1 settings → 2 rate limit → 3 validate → 4 password →
// 5 cookie. Every problem we cannot judge (a missing setting, a database
// error) refuses the login: it fails closed, never open.
export async function loginAdmin(
  _previous: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  // 1. The three settings must exist. Only their names are logged, never
  // their values.
  const storedHash = process.env.ADMIN_PASSWORD_HASH;
  const sessionSecret = process.env.SESSION_SECRET;
  const salt = process.env.IP_HASH_SALT;
  if (!storedHash || !sessionSecret || !salt) {
    const missing = [
      !storedHash && "ADMIN_PASSWORD_HASH",
      !sessionSecret && "SESSION_SECRET",
      !salt && "IP_HASH_SALT",
    ].filter(Boolean);
    console.error(`Admin login is not set up. Missing: ${missing.join(", ")}.`);
    return { status: "failed" };
  }

  // 2. Rate limit, before the password is even looked at.
  let ipHash: string;
  try {
    ipHash = hashIp(await requestIp(), salt);
    if (!(await checkLoginAllowed(ipHash))) {
      return { status: "rate-limited" };
    }
  } catch (error) {
    console.error(`Checking the admin login limit failed: ${describeError(error)}`);
    return { status: "failed" };
  }

  // 3. Validate the shape. A form with no password, or a huge one, is not a
  // guess at the password: answer "wrong" but do not count it or hash it.
  const typed = formData.get("password");
  const parsed = adminLoginSchema.safeParse({
    password: typeof typed === "string" ? typed : "",
  });
  if (!parsed.success) {
    return { status: "wrong" };
  }

  // 4. The password. A wrong one is counted against this IP hash.
  if (!(await verifyPassword(parsed.data.password, storedHash))) {
    try {
      await recordFailedLogin(ipHash);
    } catch (error) {
      console.error(`Recording a failed login failed: ${describeError(error)}`);
    }
    return { status: "wrong" };
  }

  // 5. Correct: set the session cookie, then go to /admin.
  let session: string;
  try {
    session = createSessionValue(sessionSecret);
  } catch (error) {
    console.error(`Making the admin session failed: ${describeError(error)}`);
    return { status: "failed" };
  }
  (await cookies()).set(ADMIN_COOKIE_NAME, session, adminCookieOptions());
  // redirect() works by throwing, so it stays outside any try block.
  redirect("/admin");
}
