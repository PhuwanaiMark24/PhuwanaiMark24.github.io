import { createHmac, timingSafeEqual } from "node:crypto";

// The /admin session (ADR-0003). After a correct password the server sets one
// cookie holding a signed value. This file only makes and checks that value.
// It reads no cookies and no environment variables, so tests can run it alone.
// Setting the cookie is ticket 08. Checking it on each page is ticket 09.

// How long a login lasts: 8 hours.
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

// A short secret is easy to guess, so it counts as "not set".
export const MIN_SECRET_LENGTH = 32;

// The value looks like "v1.<expiry in unix seconds>.<signature>".
// "v1" lets us change the format later without accepting old values.
const VERSION = "v1";

function isUsableSecret(secret: string | undefined): secret is string {
  return typeof secret === "string" && secret.length >= MIN_SECRET_LENGTH;
}

// HMAC-SHA256 of the text, written in base64url (safe inside a cookie).
function signature(text: string, secret: string) {
  return createHmac("sha256", secret).update(text).digest("base64url");
}

// Makes a session value that expires SESSION_MAX_AGE_SECONDS after nowMs.
export function createSessionValue(
  secret: string | undefined,
  nowMs: number = Date.now(),
) {
  if (!isUsableSecret(secret)) {
    throw new Error("SESSION_SECRET is missing or too short.");
  }
  const expiresAt = Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS;
  const text = `${VERSION}.${expiresAt}`;
  return `${text}.${signature(text, secret)}`;
}

// True only if the value is well formed, was signed with this secret, and has
// not expired. Anything else is false, never an error: a stranger can send any
// cookie text they like, and a missing secret must close the door, not open it.
export function isValidSessionValue(
  value: string | undefined,
  secret: string | undefined,
  nowMs: number = Date.now(),
) {
  if (typeof value !== "string" || !isUsableSecret(secret)) {
    return false;
  }
  const parts = value.split(".");
  if (parts.length !== 3) {
    return false;
  }
  const [version, expiresText, given] = parts;
  if (version !== VERSION || !/^\d{1,12}$/.test(expiresText)) {
    return false;
  }

  // Compare the signatures in constant time, so the time taken does not hint
  // at how many leading characters were right. timingSafeEqual throws when the
  // lengths differ, so a different length is rejected first.
  const expected = Buffer.from(signature(`${version}.${expiresText}`, secret));
  const actual = Buffer.from(given);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return false;
  }

  return Number(expiresText) > Math.floor(nowMs / 1000);
}
