import { SESSION_MAX_AGE_SECONDS } from "@/lib/admin-session";

// The /admin session cookie (ADR-0003). Ticket 08 sets it, ticket 09 reads and
// clears it, so the name and the settings live here, in one place.
export const ADMIN_COOKIE_NAME = "admin_session";

// The cookie settings:
// - httpOnly: page scripts cannot read it (cuts the damage of an XSS bug).
// - secure: sent over HTTPS only. Off in local development, where the address
//   is plain http://localhost.
// - sameSite strict: never sent with a request that starts on another site.
// - path /admin: the browser sends it to /admin pages and nowhere else.
// - maxAge: the browser drops it after 8 hours, the same time the signed value
//   inside it expires.
// To delete it later, use the same name and the same path.
export function adminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/admin",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
