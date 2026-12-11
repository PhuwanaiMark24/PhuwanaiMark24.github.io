// The book dialog (scene 3), with the real GSAP (jsdom): the words, the alt
// text, opening and closing, the motion and reduced motion.
import { StrictMode, forwardRef, useState, type Ref } from "react";
import { beforeAll, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { gsap } from "gsap";
import BookDialog from "@/components/story/BookDialog";
import { book } from "@/content/story";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={props.src} alt={props.alt} className={props.className} />
    );
  }),
}));

// jsdom has no <dialog>.showModal()/close(). These stand in for the browser.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

function Harness({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <StrictMode>
      <button type="button" onClick={() => setOpen(true)}>
        open
      </button>
      <BookDialog open={open} reducedMotion={reducedMotion} onClose={() => setOpen(false)} />
    </StrictMode>
  );
}

test("the words are exactly what the Owner supplied", () => {
  expect(book.title).toBe("The Mountain Is You");
  expect(book.author).toBe("Brianna Wiest");
  expect(book.subtitle).toBe("Transforming Self-Sabotage into Self-Mastery");
  expect(book.status).toBe("Currently reading");
  expect(book.alt).toBe("Book cover The Mountain Is You by Brianna Wiest");
  expect(JSON.stringify(book)).not.toMatch(/\[\[TODO|winner|won\b/i);
});

test("closed: nothing; open: status, title, author, subtitle and the cover with its alt text", () => {
  render(<Harness />);
  expect(screen.queryByText(book.title, { exact: false })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "open" }));
  expect(screen.getByText(book.title, { selector: "h2" })).toBeTruthy();
  expect(screen.getByText(book.author)).toBeTruthy();
  expect(screen.getByText(book.subtitle)).toBeTruthy();
  expect(screen.getByText(book.status)).toBeTruthy();
  const cover = screen.getByAltText(book.alt);
  expect(cover.getAttribute("src")).toBe("/story/book-mountain-is-you.webp");
  expect(document.querySelector("dialog")?.getAttribute("aria-label")).toBe(book.dialogLabel);
  // Only these lines of words (the four lines and the description) and the Close button are in the dialog.
  const words = [...document.querySelectorAll("[data-book-line]")].map((line) => line.textContent);
  expect(words).toEqual([book.status, book.title, book.author, book.subtitle, ...book.description]);
});

test("the cover is at most 240px wide (a token), and rests at a small tilt set by a CSS class", () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));

  const outer = screen.getByAltText(book.alt).parentElement!.parentElement as HTMLElement;
  // The picture is at most 240 px wide and, on a short screen, at most the token's height.
  expect(screen.getByAltText(book.alt).className).toContain("max-w-book-cover-w");
  expect(screen.getByAltText(book.alt).className).toContain("max-h-book-cover-max-h");
  expect(outer.className).toContain("w-fit");
  expect(outer.className).toContain("max-w-full");
  expect(outer.className).toContain("tilt-right-md");
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--spacing-book-cover-w:\s*240px/);
});

test("with motion: the cover slides in, fades and turns (set + to), then the words follow", () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));

  const inner = screen.getByAltText(book.alt).parentElement as HTMLElement;
  // GSAP has put it off to the right, invisible, before the first frame.
  expect(inner.style.visibility).toBe("hidden");
  expect(inner.style.transform).toMatch(/translate/);
  const lines = document.querySelectorAll<HTMLElement>("[data-book-line]");
  expect(lines).toHaveLength(4 + book.description.length);
  lines.forEach((line) => expect(line.style.visibility).toBe("hidden"));
});

test("reduced motion: everything is shown at once, with no GSAP at all", () => {
  const before = gsap.globalTimeline.getChildren(true, true, false).length;
  render(<Harness reducedMotion />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));

  const inner = screen.getByAltText(book.alt).parentElement as HTMLElement;
  expect(inner.getAttribute("style")).toBeNull();
  document.querySelectorAll<HTMLElement>("[data-book-line]").forEach((line) => {
    expect(line.getAttribute("style")).toBeNull();
  });
  expect(gsap.globalTimeline.getChildren(true, true, false).length).toBe(before);
});

test("the Close button closes it, and closing in the middle of the motion does not throw", () => {
  const view = render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));
  expect(() => fireEvent.click(screen.getByRole("button", { name: "Close" }))).not.toThrow();
  expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false);
  expect(screen.queryByText(book.author)).toBeNull();
  expect(() => view.unmount()).not.toThrow();
});

test("no CSS transition on what GSAP controls, and no gsap.from", () => {
  const source = readFileSync("components/story/BookDialog.tsx", "utf8");
  expect(source).not.toMatch(/transition/);
  expect(source).not.toMatch(/gsap\.from\(/);
});

test("the description has both paragraphs, exactly, with no colon and no markup", () => {
  expect(book.description).toEqual([
    "Imagine carrying a heavy backpack up a mountain and complaining that the path is far too steep. Then you open the bag and find only stones, stones you picked up and put in yourself, one by one, over many years. The job of this book is to show you those stones, so you can decide to put them down by yourself.",
    "It is a book about self-sabotage, the habits and beliefs that quietly hold us back, and about turning them into self-mastery. It is the book I am reading right now.",
  ]);
  for (const paragraph of book.description) {
    expect(paragraph).not.toContain(":");
    expect(paragraph).not.toMatch(/[*_<>#`]/);
  }

  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "open" }));
  const dialog = document.querySelector("dialog")!;
  for (const paragraph of book.description) {
    expect(dialog.textContent).toContain(paragraph);
  }
  // It scrolls by itself on a short screen, and the close button stays on screen.
  expect(dialog.className).toContain("max-h-dvh");
  expect(dialog.className).toContain("overflow-y-auto");
  expect(screen.getByRole("button", { name: "Close" }).parentElement!.className).toContain("sticky");
});

test("the details page shows the same two paragraphs", () => {
  const page = readFileSync("app/details/page.tsx", "utf8");
  expect(page).toContain("book.description.map");
});
