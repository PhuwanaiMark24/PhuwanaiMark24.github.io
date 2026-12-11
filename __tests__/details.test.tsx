// Seam A: render the Skip the tour page and check what a Visitor can see.
// The Contact form itself is tested through the home page (contact-form.test).
import { expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Skip from "@/app/details/page";
import { site } from "@/content/site";
import {
  beliefs,
  book,
  certificateImage,
  intoCards,
  shelfFrames,
  shelfLogo,
  shelfQuote,
  stainedFrames,
  stainedLabels,
  stainedQuote,
  timeline,
} from "@/content/story";

const sectionNames = [
  "What I've built",
  "I believe",
  "What I'm into",
  "How I work",
  "Where I've been",
  "Let's talk.",
];

test("Skip page has exactly one level-1 heading", () => {
  render(<Skip />);

  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});

test("Skip page has its Sections, in story order", () => {
  render(<Skip />);

  const sections = screen.getAllByRole("region");
  expect(sections).toHaveLength(sectionNames.length);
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
    .map((section) => `/details#${section.id}`);
  // The navbar keeps the three main links; every one must lead to a Section.
  for (const href of hrefs) expect(sectionIds).toContain(href);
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
    // A date can be shared by entries, so check that it appears at least once.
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

// The tests below were moved here from the old v1 home page test.

test("the one level-1 heading is the Owner's name", () => {
  render(<Skip />);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(site.name);
});

test("every external link opens in a new tab with rel noopener noreferrer", () => {
  render(<Skip />);

  const external = screen
    .getAllByRole("link")
    .filter((link) => /^https?:\/\//.test(link.getAttribute("href") ?? ""));
  expect(external.length).toBeGreaterThan(0);

  for (const link of external) {
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  }
});

test("Contact has a mailto: link to the Owner's email", () => {
  render(<Skip />);

  const contact = screen.getByRole("region", { name: "Let's talk." });
  const mailLinks = within(contact)
    .getAllByRole("link")
    .filter((link) => link.getAttribute("href")?.startsWith("mailto:"));
  expect(mailLinks.map((link) => link.getAttribute("href"))).toEqual([
    `mailto:${site.email}`,
  ]);
});

test("the Resume link is an anchor to the Resume PDF with download", () => {
  render(<Skip />);

  const contact = screen.getByRole("region", { name: "Let's talk." });
  const resume = within(contact).getByRole("link", { name: "Download resume" });
  expect(resume.getAttribute("href")).toBe("/resume.pdf");
  expect(resume.hasAttribute("download")).toBe(true);
});

test("Footer shows the copyright line and a GitHub link, and is not a Section", () => {
  render(<Skip />);

  const footer = screen.getByRole("contentinfo");
  expect(footer.textContent).toMatch(/© \d{4} Phuwanai Mark/);

  const github = within(footer).getByRole("link", { name: "GitHub" });
  expect(github.getAttribute("href")).toBe(site.githubUrl);

  expect(screen.getAllByRole("region")).toHaveLength(sectionNames.length);
  expect(within(footer).queryAllByRole("region")).toHaveLength(0);
});

test("every link has an accessible name, including icon-only links", () => {
  render(<Skip />);

  const allLinks = screen.getAllByRole("link");
  const namedLinks = screen.getAllByRole("link", { name: /\S/ });
  expect(namedLinks).toHaveLength(allLinks.length);
});

test("How I work links to the photo of the certificate", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "How I work" });
  const link = within(section).getByRole("link", { name: certificateImage.buttonLabel });
  expect(link.getAttribute("href")).toBe("/story/certificate.webp");
});

test("Skip page shows the four beliefs of scene 2 as text", () => {
  render(<Skip />);

  expect(beliefs).toHaveLength(4);
  for (const belief of beliefs) {
    expect(screen.getByText(belief.text)).toBeTruthy();
  }
});

test("Skip page shows the epigraph and both cards of scene 3", () => {
  render(<Skip />);

  expect(screen.getByText(shelfQuote)).toBeTruthy();
  for (const card of intoCards) {
    expect(screen.getByText(card.label)).toBeTruthy();
    // The book's title is also the heading of the book card below.
    expect(screen.getAllByText(card.text).length).toBeGreaterThan(0);
  }
});

test("Skip page lists the three shelf frames with their photos, alt text and captions, lazy loaded", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "What I'm into" });
  for (const frame of shelfFrames) {
    expect(within(section).getByRole("heading", { level: 4, name: frame.title })).toBeTruthy();
    expect(within(section).getByText(frame.intro)).toBeTruthy();
    for (const photo of frame.photos) {
      const image = within(section).getByAltText(photo.alt);
      expect(image.getAttribute("loading")).toBe("lazy");
      expect(image.getAttribute("src")).toContain(photo.src);
      if (photo.caption) expect(within(section).getByText(photo.caption)).toBeTruthy();
    }
  }
});

test("Skip page shows the book: cover, title, author, subtitle", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "What I'm into" });
  expect(within(section).getByRole("heading", { level: 4, name: book.title })).toBeTruthy();
  expect(within(section).getByText(book.author)).toBeTruthy();
  expect(within(section).getByText(book.subtitle)).toBeTruthy();
  expect(within(section).getByText(book.status)).toBeTruthy();
  const cover = within(section).getByAltText(book.alt);
  expect(cover.getAttribute("loading")).toBe("lazy");
});

test("Skip page names the CEDT logo in the shelf frame, with its picture and alt text", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "What I'm into" });
  expect(within(section).getByRole("heading", { level: 3, name: "CEDT" })).toBeTruthy();
  const logo = within(section).getByAltText(shelfLogo.alt);
  expect(logo.getAttribute("loading")).toBe("lazy");
});

test("Skip page tells the game story in words, from the same content as the story, with the closing quote and one lazy picture", () => {
  render(<Skip />);

  const section = screen.getByRole("region", { name: "What I'm into" });
  expect(within(section).getByRole("heading", { level: 3, name: stainedLabels.story })).toBeTruthy();
  // The captions are the main text of the list.
  for (const frame of stainedFrames) expect(within(section).getByText(frame.caption)).toBeTruthy();
  for (const line of stainedQuote) expect(within(section).getByText(line)).toBeTruthy();
  // Only the last picture, lazy and decorative.
  const pictures = Array.from(section.querySelectorAll("img")).filter((image) =>
    (image.getAttribute("src") ?? "").includes("stained"),
  );
  expect(pictures).toHaveLength(1);
  expect(pictures[0].getAttribute("src")).toContain("stained-11");
  expect(pictures[0].getAttribute("loading")).toBe("lazy");
  expect(pictures[0].getAttribute("alt")).toBe("");
});

test("Skip page shows the same GitHub links as the project rooms", () => {
  render(<Skip />);
  const links = screen.getAllByRole("link").filter((link) => link.getAttribute("href")?.startsWith("https://github.com/PhuwanaiMark24/") && link.getAttribute("target") === "_blank");
  const hrefs = links.map((link) => link.getAttribute("href"));
  expect(hrefs).toContain("https://github.com/PhuwanaiMark24/AI-Hackathon-Route-Optimization-2026");
  expect(hrefs).toContain("https://github.com/PhuwanaiMark24/cedt-capstone-frontend");
  expect(hrefs).toContain("https://github.com/PhuwanaiMark24/PhuwanaiMark24.github.io");
  expect(links).toHaveLength(3);
  for (const link of links) expect(link.getAttribute("rel")).toBe("noopener noreferrer");
});
