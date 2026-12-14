// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  SESSION_MAX_AGE_SECONDS,
  createSessionValue,
  isValidSessionValue,
} from "@/lib/admin-session";

// Two different secrets, each longer than the 32 character minimum.
const SECRET = "a".repeat(40);
const OTHER_SECRET = "b".repeat(40);
const NOW = 1_800_000_000_000; // a fixed moment, in milliseconds

describe("admin session value", () => {
  it("accepts a fresh value signed with the same secret", () => {
    const value = createSessionValue(SECRET, NOW);
    expect(isValidSessionValue(value, SECRET, NOW)).toBe(true);
  });

  it("stays valid until the expiry second, then is rejected", () => {
    const value = createSessionValue(SECRET, NOW);
    const justBefore = NOW + (SESSION_MAX_AGE_SECONDS - 1) * 1000;
    const atExpiry = NOW + SESSION_MAX_AGE_SECONDS * 1000;
    expect(isValidSessionValue(value, SECRET, justBefore)).toBe(true);
    expect(isValidSessionValue(value, SECRET, atExpiry)).toBe(false);
  });

  it("rejects an expired value", () => {
    const value = createSessionValue(SECRET, NOW);
    const muchLater = NOW + (SESSION_MAX_AGE_SECONDS + 3600) * 1000;
    expect(isValidSessionValue(value, SECRET, muchLater)).toBe(false);
  });

  it("rejects a value signed with a different secret", () => {
    const value = createSessionValue(OTHER_SECRET, NOW);
    expect(isValidSessionValue(value, SECRET, NOW)).toBe(false);
  });

  it("rejects a changed signature", () => {
    const value = createSessionValue(SECRET, NOW);
    const last = value.at(-1) === "A" ? "B" : "A";
    const tampered = value.slice(0, -1) + last;
    expect(isValidSessionValue(tampered, SECRET, NOW)).toBe(false);
  });

  it("rejects a later expiry with the old signature", () => {
    const [version, expires, signature] = createSessionValue(
      SECRET,
      NOW,
    ).split(".");
    const longer = `${version}.${Number(expires) + 100000}.${signature}`;
    expect(isValidSessionValue(longer, SECRET, NOW)).toBe(false);
  });

  it("rejects text that is not a session value, without throwing", () => {
    const real = createSessionValue(SECRET, NOW);
    const [, expires, signature] = real.split(".");
    const bad = [
      undefined,
      "",
      "garbage",
      "a.b",
      "v1.123",
      `v2.${expires}.${signature}`,
      `v1.abc.${signature}`,
      `v1.${expires}.`,
      `v1.${expires}.${signature}.extra`,
      `v1.${expires}.short`,
      `v1.${expires}.${"x".repeat(500)}`,
    ];
    for (const value of bad) {
      expect(isValidSessionValue(value, SECRET, NOW)).toBe(false);
    }
  });

  it("closes the door when the secret is missing or too short", () => {
    const value = createSessionValue(SECRET, NOW);
    expect(isValidSessionValue(value, undefined, NOW)).toBe(false);
    expect(isValidSessionValue(value, "", NOW)).toBe(false);
    expect(isValidSessionValue(value, "short", NOW)).toBe(false);
  });

  it("refuses to sign with a missing or too short secret", () => {
    expect(() => createSessionValue(undefined, NOW)).toThrow();
    expect(() => createSessionValue("short", NOW)).toThrow();
  });

  it("does not put the secret into the value", () => {
    expect(createSessionValue(SECRET, NOW)).not.toContain(SECRET);
  });
});
