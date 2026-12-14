// The signed-in /admin pages (ticket 09): the layout and the page both check
// the session on their own, and both stay out of search results. requireAdmin
// has its own tests in admin-auth.test.ts, so here it is a stand-in.
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listMessages: vi.fn(),
}));

vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/admin-logout-action", () => ({ logoutAdmin: vi.fn() }));
vi.mock("@/lib/admin-messages-action", () => ({ deleteMessageAction: vi.fn() }));
vi.mock("@/lib/db", () => ({ listMessages: mocks.listMessages }));

const noParams = { searchParams: Promise.resolve({}) };

import AdminHome from "@/app/admin/(console)/page";
import AdminLayout, { metadata } from "@/app/admin/(console)/layout";
import { adminCopy } from "@/content/admin";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdmin.mockResolvedValue(undefined);
  mocks.listMessages.mockResolvedValue([]);
});

it("is kept out of search results", () => {
  expect(metadata.robots).toEqual({ index: false, follow: false });
});

it("the layout shows a Log out button and its children for the Owner", async () => {
  render(await AdminLayout({ children: <p>inside</p> }));
  expect(screen.getByText("inside")).toBeTruthy();
  expect(screen.getByRole("button", { name: adminCopy.logout })).toBeTruthy();
  expect(mocks.requireAdmin).toHaveBeenCalledTimes(1);
});

it("the layout shows nothing when there is no session", async () => {
  mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT /admin/login"));
  await expect(AdminLayout({ children: <p>secret</p> })).rejects.toThrow(
    "NEXT_REDIRECT",
  );
});

it("the page checks the session on its own, then shows its heading", async () => {
  render(await AdminHome(noParams));
  expect(mocks.requireAdmin).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("heading", { name: adminCopy.homeTitle }),
  ).toBeTruthy();
});

it("the page shows nothing when there is no session", async () => {
  mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT /admin/login"));
  await expect(AdminHome(noParams)).rejects.toThrow("NEXT_REDIRECT");
});
