import { scrypt, timingSafeEqual } from "node:crypto";
import { MAX_PASSWORD_LENGTH } from "@/lib/admin-login-schema";

// Checks a typed password against ADMIN_PASSWORD_HASH (ADR-0003).
//
// The stored value looks like: scrypt.<N>.<r>.<p>.<salt>.<hash>
// N, r and p are the scrypt cost settings, salt and hash are base64url.
// Dots are used on purpose: Next.js reads .env files with variable expansion,
// so a "$" in the value would be treated as a variable and cut off.
// scripts/make-admin-hash.mjs makes this value. The password itself is never
// stored, logged or returned.

// Only settings in this range are accepted. They are the ones the script
// writes (N 16384, r 8, p 1), with room to make it slower later.
const MIN_N = 2 ** 14;
const MAX_N = 2 ** 16;
const MAX_R = 8;
const MAX_P = 4;

// scrypt refuses to use more than 32 MB unless told it may.
const MAX_MEMORY_BYTES = 128 * 1024 * 1024;

type StoredHash = {
  n: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
};

function isWholeNumber(text: string) {
  return /^\d{1,7}$/.test(text);
}

// Reads the stored value. Returns null if it is missing or not in the format,
// so the check fails closed instead of throwing.
function parseStoredHash(stored: string | undefined): StoredHash | null {
  if (typeof stored !== "string") {
    return null;
  }
  const parts = stored.split(".");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return null;
  }
  const [, nText, rText, pText, saltText, hashText] = parts;
  if (![nText, rText, pText].every(isWholeNumber)) {
    return null;
  }
  const n = Number(nText);
  const r = Number(rText);
  const p = Number(pText);
  const isPowerOfTwo = (n & (n - 1)) === 0;
  if (!isPowerOfTwo || n < MIN_N || n > MAX_N) return null;
  if (r < 1 || r > MAX_R || p < 1 || p > MAX_P) return null;

  const salt = Buffer.from(saltText, "base64url");
  const hash = Buffer.from(hashText, "base64url");
  if (salt.length < 8 || hash.length < 16) {
    return null;
  }
  return { n, r, p, salt, hash };
}

function derive(password: string, stored: StoredHash) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      stored.salt,
      stored.hash.length,
      { N: stored.n, r: stored.r, p: stored.p, maxmem: MAX_MEMORY_BYTES },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

// True only when the password matches. Every other case is false: an empty or
// too long password, a missing or broken stored value, or an scrypt error.
export async function verifyPassword(
  password: string,
  stored: string | undefined,
) {
  if (
    typeof password !== "string" ||
    password.length === 0 ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    return false;
  }
  const parsed = parseStoredHash(stored);
  if (!parsed) {
    return false;
  }
  try {
    const key = await derive(password, parsed);
    // Constant-time compare, same lengths guaranteed (key is hash.length long).
    return timingSafeEqual(key, parsed.hash);
  } catch {
    return false;
  }
}
