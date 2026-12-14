import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME } from "@/lib/admin-cookie";
import { isValidSessionValue } from "@/lib/admin-session";

// Where a person without a session is sent.
export const ADMIN_LOGIN_PATH = "/admin/login";

// True when the request carries a valid, unexpired /admin session cookie.
// Anything we cannot judge (no cookie, no secret, a broken value) is "no": it
// fails closed, never open.
export async function isAdmin(): Promise<boolean> {
  // The cookie is read FIRST, even when there is no secret to check it with.
  // Reading cookies() is what tells Next that a page depends on the request,
  // so it is never built ahead of time. Without it, a build with no
  // SESSION_SECRET would store the "go to the login page" answer as a fixed
  // page and show it to everyone, the Owner too.
  const value = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  const secret = process.env.SESSION_SECRET;
  if (!secret || !value) return false;
  try {
    return isValidSessionValue(value, secret);
  } catch {
    return false;
  }
}

// The one gate for /admin (ADR-0003, no middleware). Call it in the /admin
// layout, in every /admin page, and first in every admin Server Action. A
// layout does not run again when the Owner moves between pages, and a Server
// Action can be called by anyone who knows its address, so each place checks
// on its own. Without a session it redirects, which stops the code after it.
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    redirect(ADMIN_LOGIN_PATH);
  }
}
