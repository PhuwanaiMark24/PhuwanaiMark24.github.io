// @vitest-environment node
// requireAdmin() and the logout action (ticket 09, ADR-0003). The real session
// code runs. Only next/headers (the cookie jar) and next/navigation (redirect)
// are replaced.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieGet: vi.fn(),
  cookieSet: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: mocks.cookieGet, set: mocks.cookieSet })),
}));

// The real redirect() works by throwing, so this one does too.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

import { ADMIN_COOKIE_NAME } from "@/lib/admin-cookie";
import { isAdmin, requireAdmin } from "@/lib/admin-auth";
import { logoutAdmin } from "@/lib/admin-logout-action";
import { createSessionValue, SESSION_MAX_AGE_SECONDS } from "@/lib/admin-session";

const SECRET = "s".repeat(40);

// The browser sends this cookie (or nothing).
function sendCookie(value: string | undefined) {
  mocks.cookieGet.mockImplementation((name: string) =>
    name === ADMIN_COOKIE_NAME && value !== undefined ? { name, value } : undefined,
  );
}

async function redirectedTo(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("NEXT_REDIRECT ")) {
      return message.slice("NEXT_REDIRECT ".length);
    }
    throw error;
  }
  return null;
}

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  sendCookie(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("requireAdmin", () => {
  it("lets a valid session through", async () => {
    sendCookie(createSessionValue(SECRET));
    expect(await isAdmin()).toBe(true);
    expect(await redirectedTo(requireAdmin)).toBeNull();
  });

  it("sends a request with no cookie to the login page", async () => {
    expect(await isAdmin()).toBe(false);
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
  });

  it("sends a changed cookie to the login page", async () => {
    const good = createSessionValue(SECRET);
    sendCookie(`${good.slice(0, -2)}xx`);
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
    sendCookie("not a session at all");
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
  });

  it("sends an expired session to the login page", async () => {
    const nineHoursAgo = Date.now() - (SESSION_MAX_AGE_SECONDS + 3600) * 1000;
    sendCookie(createSessionValue(SECRET, nineHoursAgo));
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
  });

  it("sends a session signed with another secret to the login page", async () => {
    sendCookie(createSessionValue("o".repeat(40)));
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
  });

  it("reads the cookie even when there is no secret, so Next never builds /admin ahead of time", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    expect(await isAdmin()).toBe(false);
    expect(mocks.cookieGet).toHaveBeenCalledWith(ADMIN_COOKIE_NAME);
  });

  it("fails closed when SESSION_SECRET is missing or too short", async () => {
    sendCookie(createSessionValue(SECRET));
    vi.stubEnv("SESSION_SECRET", "");
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
    vi.stubEnv("SESSION_SECRET", "short");
    expect(await redirectedTo(requireAdmin)).toBe("/admin/login");
  });
});

describe("logoutAdmin", () => {
  it("is rejected without a session, and clears nothing", async () => {
    expect(await redirectedTo(logoutAdmin)).toBe("/admin/login");
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("with a session, expires the same cookie on the same path and goes to the login page", async () => {
    sendCookie(createSessionValue(SECRET));
    expect(await redirectedTo(logoutAdmin)).toBe("/admin/login");
    expect(mocks.cookieSet).toHaveBeenCalledTimes(1);
    const [name, value, options] = mocks.cookieSet.mock.calls[0];
    expect(name).toBe(ADMIN_COOKIE_NAME);
    expect(value).toBe("");
    expect(options.maxAge).toBe(0);
    expect(options.path).toBe("/admin");
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("strict");
  });
});
