import { countFailedAdminLogins, recordFailedAdminLogin } from "@/lib/db";

// The /admin login rate limit (ADR-0003). It counts failed logins per IP hash
// over the last hour. Over the limit, the login is refused without even
// checking the password, so a stranger cannot keep guessing.
// The IP is already hashed with the secret salt by the caller (ticket 08).

// The Owner can change this one number. Proposal: 5 failed tries per hour.
export const MAX_FAILED_LOGINS_PER_HOUR = 5;

// The decision, with no database: blocked once the count reaches the limit.
export function isLoginBlocked(
  failedInLastHour: number,
  limit: number = MAX_FAILED_LOGINS_PER_HOUR,
) {
  return failedInLastHour >= limit;
}

// True when this IP hash may try to log in now. If the database fails, this
// throws: the caller must treat that as "do not log in" (fail closed), never
// as "allowed".
export async function checkLoginAllowed(ipHash: string) {
  const failed = await countFailedAdminLogins(ipHash);
  return !isLoginBlocked(failed);
}

// Call this after a wrong password. A correct password is not recorded.
export async function recordFailedLogin(ipHash: string) {
  await recordFailedAdminLogin(ipHash);
}
