// @vitest-environment node
// The /admin login Server Action (ticket 08, ADR-0003). The real action, the
// real rate limit, the real password check and the real session code run.
// Only the boundaries are mocked: the database (lib/db), the request headers
// and cookies (next/headers) and redirect (next/navigation). No test talks to
// a real database.
import { scryptSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieSet: vi.fn(),
  headers: vi.fn(),
  countFailed: vi.fn(),
  recordFailed: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: mocks.headers,
  cookies: vi.fn(async () => ({ set: mocks.cookieSet })),
}));

// The real redirect() works by throwing, so this one does too.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

vi.mock("@/lib/db", () => ({
  countFailedAdminLogins: mocks.countFailed,
  recordFailedAdminLogin: mocks.recordFailed,
}));

import { ADMIN_COOKIE_NAME } from "@/lib/admin-cookie";
import { loginAdmin, type AdminLoginState } from "@/lib/admin-login-action";
import { isValidSessionValue, SESSION_MAX_AGE_SECONDS } from "@/lib/admin-session";

const PASSWORD = "correct horse battery staple";
const SESSION_SECRET = "s".repeat(40);
const SALT = "test-ip-salt";
const FAKE_IP = "203.0.113.7";

// A stored hash in the same format the script prints, built here with a
// fixed salt so the test needs no script.
function makeStoredHash(password: string) {
  const salt = Buffer.from("0123456789abcdef");
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt.16384.8.1.${salt.toString("base64url")}.${hash.toString("base64url")}`;
}
const STORED_HASH = makeStoredHash(PASSWORD);

const idle: AdminLoginState = { status: "idle" };

function form(password: string | null) {
  const data = new FormData();
  if (password !== null) data.set("password", password);
  return data;
}

// Runs the action. A correct password ends in a redirect, which throws, so
// this returns the redirect target instead of a state.
async function tryLogin(password: string | null) {
  try {
    return { state: await loginAdmin(idle, form(password)), redirectedTo: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("NEXT_REDIRECT ")) {
      return { state: null, redirectedTo: message.slice("NEXT_REDIRECT ".length) };
    }
    throw error;
  }
}

let errorLog: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD_HASH", STORED_HASH);
  vi.stubEnv("SESSION_SECRET", SESSION_SECRET);
  vi.stubEnv("IP_HASH_SALT", SALT);
  mocks.headers.mockResolvedValue(
    new Headers({ "x-forwarded-for": `${FAKE_IP}, 10.0.0.1` }),
  );
  mocks.countFailed.mockResolvedValue(0);
  mocks.recordFailed.mockResolvedValue(undefined);
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("a correct password", () => {
  it("sets the session cookie and goes to /admin", async () => {
    const result = await tryLogin(PASSWORD);
    expect(result.redirectedTo).toBe("/admin");
    expect(mocks.cookieSet).toHaveBeenCalledTimes(1);
    const [name, value] = mocks.cookieSet.mock.calls[0];
    expect(name).toBe(ADMIN_COOKIE_NAME);
    expect(isValidSessionValue(value, SESSION_SECRET)).toBe(true);
  });

  it("sets the cookie flags: httpOnly, sameSite strict, path /admin, 8 hours", async () => {
    await tryLogin(PASSWORD);
    const options = mocks.cookieSet.mock.calls[0][2];
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("strict");
    expect(options.path).toBe("/admin");
    expect(options.maxAge).toBe(SESSION_MAX_AGE_SECONDS);
  });

  it("marks the cookie secure in production, and not in local development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await tryLogin(PASSWORD);
    expect(mocks.cookieSet.mock.calls[0][2].secure).toBe(true);

    mocks.cookieSet.mockClear();
    vi.stubEnv("NODE_ENV", "development");
    await tryLogin(PASSWORD);
    expect(mocks.cookieSet.mock.calls[0][2].secure).toBe(false);
  });

  it("is not recorded as a failed login", async () => {
    await tryLogin(PASSWORD);
    expect(mocks.recordFailed).not.toHaveBeenCalled();
  });
});

describe("a wrong password", () => {
  it("answers wrong, sets no cookie and does not redirect", async () => {
    const result = await tryLogin("not the password at all");
    expect(result.state).toEqual({ status: "wrong" });
    expect(result.redirectedTo).toBeNull();
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("records one failed login under a salted hash, never the raw IP", async () => {
    await tryLogin("not the password at all");
    expect(mocks.recordFailed).toHaveBeenCalledTimes(1);
    const recorded = mocks.recordFailed.mock.calls[0][0];
    expect(recorded).toMatch(/^[0-9a-f]{64}$/);
    expect(recorded).not.toContain(FAKE_IP);
  });

  it("still answers wrong when recording the failure fails", async () => {
    mocks.recordFailed.mockRejectedValue(new Error("db down"));
    const result = await tryLogin("not the password at all");
    expect(result.state).toEqual({ status: "wrong" });
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("answers wrong for a missing or empty password, without counting it", async () => {
    expect((await tryLogin(null)).state).toEqual({ status: "wrong" });
    expect((await tryLogin("")).state).toEqual({ status: "wrong" });
    expect((await tryLogin("x".repeat(500))).state).toEqual({ status: "wrong" });
    expect(mocks.recordFailed).not.toHaveBeenCalled();
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });
});

describe("the rate limit", () => {
  it("refuses a blocked IP even with the correct password", async () => {
    mocks.countFailed.mockResolvedValue(5);
    const result = await tryLogin(PASSWORD);
    expect(result.state).toEqual({ status: "rate-limited" });
    expect(result.redirectedTo).toBeNull();
    expect(mocks.cookieSet).not.toHaveBeenCalled();
    expect(mocks.recordFailed).not.toHaveBeenCalled();
  });

  it("asks about the hash of the IP, not the raw IP", async () => {
    await tryLogin("not the password at all");
    const asked = mocks.countFailed.mock.calls[0][0];
    expect(asked).toMatch(/^[0-9a-f]{64}$/);
    expect(asked).not.toContain(FAKE_IP);
  });
});

describe("failing closed", () => {
  it("refuses when the database cannot be asked", async () => {
    mocks.countFailed.mockRejectedValue(new Error("db down"));
    const result = await tryLogin(PASSWORD);
    expect(result.state).toEqual({ status: "failed" });
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it.each(["ADMIN_PASSWORD_HASH", "SESSION_SECRET", "IP_HASH_SALT"])(
    "refuses when %s is missing, and logs only the name",
    async (name) => {
      vi.stubEnv(name, "");
      const result = await tryLogin(PASSWORD);
      expect(result.state).toEqual({ status: "failed" });
      expect(mocks.cookieSet).not.toHaveBeenCalled();
      expect(errorLog).toHaveBeenCalledTimes(1);
      expect(String(errorLog.mock.calls[0][0])).toContain(name);
    },
  );

  it("refuses when SESSION_SECRET is too short to sign with", async () => {
    vi.stubEnv("SESSION_SECRET", "short");
    const result = await tryLogin(PASSWORD);
    expect(result.state).toEqual({ status: "failed" });
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("never writes the password, the hash or the secret to the log", async () => {
    await tryLogin("not the password at all");
    mocks.countFailed.mockRejectedValue(new Error(`db down ${PASSWORD}`));
    await tryLogin(PASSWORD);
    vi.stubEnv("SESSION_SECRET", "");
    await tryLogin(PASSWORD);
    const logged = JSON.stringify(errorLog.mock.calls);
    expect(logged).not.toContain(PASSWORD);
    expect(logged).not.toContain(STORED_HASH);
    expect(logged).not.toContain(SESSION_SECRET);
  });
});
