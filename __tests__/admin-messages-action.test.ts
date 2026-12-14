// @vitest-environment node
// The Delete action (ticket 10, ADR-0003). The real requireAdmin, the real
// session code and the real Zod check run. Only the database (lib/db), the
// cookie jar (next/headers), redirect and revalidatePath are replaced. No test
// talks to a real database.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieGet: vi.fn(),
  deleteMessage: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: mocks.cookieGet })),
}));

// The real redirect() works by throwing, so this one does too.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/db", () => ({ deleteMessage: mocks.deleteMessage }));

import { ADMIN_COOKIE_NAME } from "@/lib/admin-cookie";
import { deleteMessageAction } from "@/lib/admin-messages-action";
import { createSessionValue } from "@/lib/admin-session";

const SECRET = "s".repeat(40);
const GOOD_ID = "3f8b8f6e-2a41-4d7a-9c55-0a1b2c3d4e5f";

function loggedIn(yes: boolean) {
  const value = createSessionValue(SECRET);
  mocks.cookieGet.mockImplementation((name: string) =>
    yes && name === ADMIN_COOKIE_NAME ? { name, value } : undefined,
  );
}

function form(id: string | null) {
  const data = new FormData();
  if (id !== null) data.set("id", id);
  return data;
}

// Runs the action and returns where it redirected to.
async function redirectedTo(id: string | null) {
  try {
    await deleteMessageAction(form(id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("NEXT_REDIRECT ")) {
      return message.slice("NEXT_REDIRECT ".length);
    }
    throw error;
  }
  return null;
}

let errorLog: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
  loggedIn(true);
  mocks.deleteMessage.mockResolvedValue(true);
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("when the Owner is logged in", () => {
  it("deletes the Message, refreshes the list and goes back to it", async () => {
    expect(await redirectedTo(GOOD_ID)).toBe("/admin");
    expect(mocks.deleteMessage).toHaveBeenCalledExactlyOnceWith(GOOD_ID);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("counts a Message that is already gone as done", async () => {
    mocks.deleteMessage.mockResolvedValue(false);
    expect(await redirectedTo(GOOD_ID)).toBe("/admin");
  });

  it.each([
    ["no id at all", null],
    ["an empty id", ""],
    ["a word", "abc"],
    ["a number", "12345"],
    ["SQL", "x' or '1'='1"],
    ["a UUID with an extra part", `${GOOD_ID}-extra`],
  ])("refuses %s and does not touch the database", async (_name, id) => {
    expect(await redirectedTo(id)).toBe("/admin?error=delete");
    expect(mocks.deleteMessage).not.toHaveBeenCalled();
  });

  it("shows the error and logs only the error's name when the database fails", async () => {
    mocks.deleteMessage.mockRejectedValue(
      new Error("failed query for ada@example.com, Hello there"),
    );
    expect(await redirectedTo(GOOD_ID)).toBe("/admin?error=delete");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    const logged = JSON.stringify(errorLog.mock.calls);
    expect(logged).not.toContain("ada@example.com");
    expect(logged).not.toContain("Hello there");
  });
});

describe("when nobody is logged in", () => {
  beforeEach(() => loggedIn(false));

  it("is rejected and deletes nothing", async () => {
    expect(await redirectedTo(GOOD_ID)).toBe("/admin/login");
    expect(mocks.deleteMessage).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("is rejected before the id is even looked at", async () => {
    expect(await redirectedTo("abc")).toBe("/admin/login");
    expect(await redirectedTo(null)).toBe("/admin/login");
    expect(mocks.deleteMessage).not.toHaveBeenCalled();
  });
});
