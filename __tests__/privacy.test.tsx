// Render the Privacy page and check what a Visitor can see and use (same style as Seam A).
import { expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Privacy from "@/app/privacy/page";

// One topic per item in BRIEF §7.1 "Privacy page".
const topicNames = [
  "What I collect",
  "Why I collect it",
  "Who processes it",
  "How long I keep it",
  "How to see or delete your data",
];

test("Privacy page has exactly one level-1 heading", () => {
  render(<Privacy />);

  const headings = screen.getAllByRole("heading", { level: 1 });
  expect(headings).toHaveLength(1);
  expect(headings[0].textContent).toBe("Privacy");
});

test("Privacy page has a level-2 heading for every topic, in order", () => {
  render(<Privacy />);

  const main = screen.getByRole("main");
  const headings = within(main).getAllByRole("heading", { level: 2 });
  expect(headings.map((heading) => heading.textContent)).toEqual(topicNames);
});

test("Privacy page is not a Section: no regions on the page", () => {
  render(<Privacy />);

  expect(screen.queryAllByRole("region")).toHaveLength(0);
});

test("the Navbar links lead to the Skip the tour Sections", () => {
  render(<Privacy />);

  const nav = screen.getByRole("navigation", { name: "Main" });
  const hrefs = within(nav)
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
  expect(hrefs).toEqual(["/details#built", "/details#been", "/details#contact"]);
});

test("Privacy page has the Footer", () => {
  render(<Privacy />);

  expect(screen.getByRole("contentinfo")).toBeTruthy();
});
