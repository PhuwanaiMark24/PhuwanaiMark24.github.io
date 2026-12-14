// The /admin/login page (ticket 08): what a person sees, and that it stays out
// of search results. The Server Action itself is tested in admin-login.test.ts,
// so here it is replaced by a stand-in.
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("@/lib/admin-login-action", () => ({ loginAdmin: vi.fn() }));

import AdminLogin, { metadata } from "@/app/admin/login/page";
import { adminCopy } from "@/content/admin";

it("is kept out of search results", () => {
  expect(metadata.robots).toEqual({ index: false, follow: false });
});

it("shows a heading, a password field and a log in button", () => {
  render(<AdminLogin />);
  expect(
    screen.getByRole("heading", { name: adminCopy.loginTitle }),
  ).toBeTruthy();
  const field = screen.getByLabelText(adminCopy.passwordLabel);
  expect(field.getAttribute("type")).toBe("password");
  expect(field.getAttribute("autocomplete")).toBe("current-password");
  expect(screen.getByRole("button", { name: adminCopy.submit })).toBeTruthy();
});

it("has no link to anywhere (the page is not linked from the site either)", () => {
  render(<AdminLogin />);
  expect(screen.queryAllByRole("link")).toHaveLength(0);
});
