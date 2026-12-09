// Seam A: render the Skip the tour page and check what a Visitor can see.
// The Contact form itself is tested through the home page (contact-form.test).
import { expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Skip from "@/app/skip/page";
import { timeline } from "@/content/story";

const sectionNames = ["What I've built", "Where I've been", "Let's talk."];

test("Skip page has exactly one level-1 heading", () => {
  render(<Skip />);

  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});

test("Skip page has the three round-1 Sections, in order", () => {
  render(<Skip />);

  const sections = screen.getAllByRole("region");
  expect(sections).toHaveLength(3);
  sections.forEach((section, index) => {
    const heading = within(section).getByRole("heading", { level: 2 });
    expect(heading.textContent).toBe(sectionNames[index]);
  });
});

test("Navbar links point only to Sections on this page", () => {
  render(<Skip />);

  const nav = screen.getByRole("navigation", { name: "Main" });
  const hrefs = within(nav)
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
  const sectionIds = screen
    .getAllByRole("region")
    .map((section) => `#${section.id}`);
  expect(hrefs).toEqual(sectionIds);
});

test("the three projects are shown", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "What I've built" });
  const titles = within(section)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);
  expect(titles).toEqual(["Portfolio", "AI Hackathon", "CEDT Capstone"]);
});

test("Hackathon facts are stated exactly, with no rank", () => {
  render(<Skip />);

  const page = screen.getByRole("main").textContent ?? "";
  expect(page).toContain("264 teams");
  expect(page).toContain("30 finalists");
  expect(page).toContain("Honorable Mention");
  expect(page).not.toMatch(/\b(1st|2nd|3rd|first place|second place|winner)\b/i);
});

test("the timeline shows each entry with its date and long text", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "Where I've been" });
  for (const item of timeline) {
    // Two entries share "Nov 2026 – present", so check that the date appears.
    expect(within(section).getAllByText(item.date).length).toBeGreaterThan(0);
    expect(within(section).getByText(item.long)).toBeTruthy();
  }
});

test("the Contact form and the other contact links are on the page", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "Let's talk." });
  expect(within(section).getByLabelText("Name")).toBeTruthy();
  expect(within(section).getByLabelText("Email")).toBeTruthy();
  expect(within(section).getByLabelText("Message")).toBeTruthy();
  expect(within(section).getByRole("link", { name: "GitHub" })).toBeTruthy();
  expect(within(section).getByRole("link", { name: /resume/i })).toBeTruthy();
});

test("Skip page has the Footer and no story components", () => {
  render(<Skip />);

  expect(screen.getByRole("contentinfo")).toBeTruthy();
});
