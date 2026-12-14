// The Messages list on /admin (ticket 10): what the Owner sees in each case.
// The database, the session check and the Delete action are stand-ins; the
// action itself is tested in admin-messages-action.test.ts.
import { render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  listMessages: vi.fn(),
}));

vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/admin-messages-action", () => ({ deleteMessageAction: vi.fn() }));
vi.mock("@/lib/db", () => ({ listMessages: mocks.listMessages }));

import AdminHome from "@/app/admin/(console)/page";
import { adminCopy } from "@/content/admin";

const first = {
  id: "3f8b8f6e-2a41-4d7a-9c55-0a1b2c3d4e5f",
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "Hello, I would like to talk about a project.",
  createdAt: new Date("2026-12-14T03:14:00Z"),
};
const second = {
  id: "9a1c7d20-5b3e-4f68-8d12-7e6f5a4b3c2d",
  name: "Grace Hopper",
  email: "grace@example.com",
  message: "Line one\nLine two",
  createdAt: new Date("2026-12-13T08:00:00Z"),
};

function page(error?: string) {
  return AdminHome({ searchParams: Promise.resolve(error ? { error } : {}) });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdmin.mockResolvedValue(undefined);
  mocks.listMessages.mockResolvedValue([first, second]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it("checks the session before it reads any Message", async () => {
  mocks.requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT /admin/login"));
  await expect(page()).rejects.toThrow("NEXT_REDIRECT");
  expect(mocks.listMessages).not.toHaveBeenCalled();
});

it("shows each Message with its name, email, text and time, in the order given", async () => {
  render(await page());
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(within(items[0]).getByText("Ada Lovelace")).toBeTruthy();
  expect(within(items[0]).getByText("ada@example.com")).toBeTruthy();
  expect(
    within(items[0]).getByText("Hello, I would like to talk about a project."),
  ).toBeTruthy();
  // 03:14 UTC is 10:14 in Bangkok.
  expect(within(items[0]).getByText(/14 Dec 2026.*10:14/)).toBeTruthy();
  expect(within(items[1]).getByText("Grace Hopper")).toBeTruthy();
});

it("shows a Message that holds HTML as plain text", async () => {
  mocks.listMessages.mockResolvedValue([
    { ...first, message: "<script>alert(1)</script><b>hi</b>" },
  ]);
  const { container } = render(await page());
  expect(screen.getByText("<script>alert(1)</script><b>hi</b>")).toBeTruthy();
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelector("b")).toBeNull();
});

it("puts a permanent-delete warning and the Message id in each delete form", async () => {
  const { container } = render(await page());
  expect(screen.getAllByText(adminCopy.deleteWarning)).toHaveLength(2);
  const ids = Array.from(
    container.querySelectorAll<HTMLInputElement>('input[name="id"]'),
  ).map((input) => input.value);
  expect(ids).toEqual([first.id, second.id]);
  expect(
    screen.getAllByRole("button", { name: adminCopy.deleteConfirm, hidden: true }),
  ).toHaveLength(2);
});

it("shows an empty state, not an error, when there are no Messages", async () => {
  mocks.listMessages.mockResolvedValue([]);
  render(await page());
  expect(screen.getByText(adminCopy.empty)).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("says the Messages could not be loaded, not that there are none, when the database fails", async () => {
  mocks.listMessages.mockRejectedValue(new Error("db down"));
  render(await page());
  expect(screen.getByRole("alert").textContent).toBe(adminCopy.loadFailed);
  expect(screen.queryByText(adminCopy.empty)).toBeNull();
});

it("shows the delete error when the address says a delete failed", async () => {
  render(await page("delete"));
  expect(screen.getByRole("alert").textContent).toBe(adminCopy.deleteFailed);
});

it("ignores any other error word in the address", async () => {
  render(await page("<b>boo</b>"));
  expect(screen.queryByRole("alert")).toBeNull();
});
