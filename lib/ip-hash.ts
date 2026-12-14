import { createHash } from "node:crypto";
import { headers } from "next/headers";

// Used when a request has no IP header. All such requests then share one
// limit, which is stricter, but the limit never switches off.
const NO_IP_KEY = "no-ip";

// The Visitor's IP as Vercel reports it. Vercel sets x-forwarded-for itself
// (it replaces any value the browser sent), with the client's IP first.
// x-real-ip is Vercel's other header with the same IP, used as a backup.
// Shared by the Contact form and the /admin login (both rate limits).
export async function requestIp() {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0];
  const realIp = requestHeaders.get("x-real-ip");
  return forwardedFor?.trim() || realIp?.trim() || NO_IP_KEY;
}

// Salted SHA-256 of the IP as 64 hex characters. Without the secret salt,
// someone with the table could hash every possible IP and match them.
export function hashIp(ip: string, salt: string) {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}
