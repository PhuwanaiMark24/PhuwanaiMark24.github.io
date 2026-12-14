// @vitest-environment node
// The decision is a pure function, tested alone. The database part is tested
// with lib/db mocked, so no test talks to a real database.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_FAILED_LOGINS_PER_HOUR,
  checkLoginAllowed,
  isLoginBlocked,
  recordFailedLogin,
} from "@/lib/admin-rate-limit";
import { countFailedAdminLogins, recordFailedAdminLogin } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  countFailedAdminLogins: vi.fn(),
  recordFailedAdminLogin: vi.fn(),
}));

const countMock = vi.mocked(countFailedAdminLogins);
const recordMock = vi.mocked(recordFailedAdminLogin);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("isLoginBlocked (no database)", () => {
  it("allows fewer failures than the limit", () => {
    expect(isLoginBlocked(0)).toBe(false);
    expect(isLoginBlocked(MAX_FAILED_LOGINS_PER_HOUR - 1)).toBe(false);
  });

  it("blocks at the limit and above", () => {
    expect(isLoginBlocked(MAX_FAILED_LOGINS_PER_HOUR)).toBe(true);
    expect(isLoginBlocked(MAX_FAILED_LOGINS_PER_HOUR + 50)).toBe(true);
  });

  it("uses a limit that is passed in", () => {
    expect(isLoginBlocked(2, 3)).toBe(false);
    expect(isLoginBlocked(3, 3)).toBe(true);
  });

  it("starts at 5 failed tries per hour", () => {
    expect(MAX_FAILED_LOGINS_PER_HOUR).toBe(5);
  });
});

describe("checkLoginAllowed (database mocked)", () => {
  it("allows when the count is under the limit", async () => {
    countMock.mockResolvedValue(MAX_FAILED_LOGINS_PER_HOUR - 1);
    expect(await checkLoginAllowed("hash-a")).toBe(true);
  });

  it("refuses when the count has reached the limit", async () => {
    countMock.mockResolvedValue(MAX_FAILED_LOGINS_PER_HOUR);
    expect(await checkLoginAllowed("hash-a")).toBe(false);
  });

  it("asks the database about the hash it was given", async () => {
    countMock.mockResolvedValue(0);
    await checkLoginAllowed("hash-b");
    expect(countMock).toHaveBeenCalledWith("hash-b");
  });

  it("throws when the database fails, so the caller can refuse", async () => {
    countMock.mockRejectedValue(new Error("db down"));
    await expect(checkLoginAllowed("hash-a")).rejects.toThrow("db down");
  });
});

describe("recordFailedLogin (database mocked)", () => {
  it("records the hash", async () => {
    recordMock.mockResolvedValue(undefined);
    await recordFailedLogin("hash-c");
    expect(recordMock).toHaveBeenCalledTimes(1);
    expect(recordMock).toHaveBeenCalledWith("hash-c");
  });

  it("throws when the database fails", async () => {
    recordMock.mockRejectedValue(new Error("db down"));
    await expect(recordFailedLogin("hash-c")).rejects.toThrow("db down");
  });
});
