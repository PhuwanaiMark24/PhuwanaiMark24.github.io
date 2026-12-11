// Scene 4: the yellow Post-it that lands in Done can be pressed to read the
// Owner's note. GSAP is mocked: the fake timeline reports the scroll progress
// the test chooses, so "landed" and "not yet" can both be checked.
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import SceneFour from "@/components/story/SceneFour";
import { board, noteLandedAt, noteRing } from "@/components/story/motion";
import { certificateImage, closeLabel, stickyNote } from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  registerPlugin: vi.fn(),
  set: vi.fn(),
  to: vi.fn(),
  timeline: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    set: gsapMock.set,
    to: gsapMock.to,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { create: vi.fn() } }));
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} src={props.src} alt={props.alt} className={props.className} />;
  }),
}));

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

let progress = 0;
let onUpdate: (() => void) | undefined;
let steps: { target: unknown; vars: Record<string, unknown>; at: number }[] = [];
beforeEach(() => {
  progress = 0;
  onUpdate = undefined;
  steps = [];
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((config: { onUpdate?: () => void }) => {
    onUpdate = config.onUpdate;
    const recorder = {
      progress: () => progress,
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ target, vars, at });
        return recorder;
      },
      fromTo: () => recorder,
    };
    return recorder;
  });
});

const noteButton = () => document.querySelector("[data-note-button]") as HTMLButtonElement;
const scrollTo = (value: number) => {
  progress = value;
  act(() => onUpdate?.());
};

test("the button has the name 'Read the note', a reach 16px wider than the note on every side, at the Done place", () => {
  render(<SceneFour reducedMotion={false} />);
  expect(stickyNote.buttonLabel).toBe("Read the note");
  expect(noteButton().getAttribute("aria-label")).toBe("Read the note");
  expect(noteButton().querySelector("span")!.className).toContain("-inset-4");
  const done = board.sheet.stops[board.sheet.stops.length - 1];
  expect(noteButton().style.left).toBe(`${done.x}%`);
  expect(noteButton().style.top).toBe(`${done.y}%`);
  // It is not a pixel value and not an arbitrary class.
  expect(readFileSync("components/story/SceneFour.tsx", "utf8")).not.toMatch(/(?:min-[hw]|[hw]|text|p|m)-\[/);
});

test("before the Post-it has landed the button is inert and hidden by GSAP (autoAlpha); it shows when it lands", () => {
  render(<SceneFour reducedMotion={false} />);
  expect(noteButton().hasAttribute("inert")).toBe(true);
  expect(noteButton().className).toContain("invisible");
  expect(gsapMock.set).toHaveBeenCalledWith(noteButton(), { autoAlpha: 0 });
  const show = steps.find((step) => step.target === noteButton())!;
  expect(show.vars.autoAlpha).toBe(1);
  expect(show.at).toBe(noteLandedAt);
  // The Post-it's last move is over exactly then.
  const last = board.sheet.moves[board.sheet.moves.length - 1];
  expect(noteLandedAt).toBeCloseTo(last.at + last.duration, 10);

  scrollTo(noteLandedAt - 0.01);
  expect(noteButton().hasAttribute("inert")).toBe(true);
  scrollTo(noteLandedAt + 0.01);
  expect(noteButton().hasAttribute("inert")).toBe(false);
  // The ring blinks gently (GSAP) from then on.
  const blink = gsapMock.to.mock.calls.find((call) => call[1].repeat === -1)!;
  expect(blink[1]).toMatchObject({ opacity: noteRing.low, duration: noteRing.seconds, yoyo: true });
  // Scrolling back above it makes it inert again.
  scrollTo(0.05);
  expect(noteButton().hasAttribute("inert")).toBe(true);
});

test("pressing it opens the note, with the exact words, no colon; Close and Esc close it and the focus comes back", () => {
  expect(stickyNote.text).toBe(
    "I was really determined to make this work, and I hope everyone likes it. I put all the faith I have into it, and I hope you enjoy it too. I live by the saying that Rome wasn't built in a day.",
  );
  expect(stickyNote.text).not.toContain(":");
  render(<SceneFour reducedMotion={false} />);
  scrollTo(noteLandedAt + 0.01);
  const dialog = document.querySelectorAll("dialog")[1] as HTMLDialogElement;
  expect(dialog.hasAttribute("open")).toBe(false);

  noteButton().focus();
  fireEvent.click(noteButton());
  expect(dialog.hasAttribute("open")).toBe(true);
  expect(within(dialog).getByText(stickyNote.text)).toBeTruthy();
  expect(dialog.className).toContain("max-h-dvh");
  expect(dialog.className).toContain("overflow-y-auto");
  // The handwriting font of the other notes, on the yellow paper.
  expect(within(dialog).getByText(stickyNote.text).className).toContain("font-handwriting");
  expect(dialog.innerHTML).toContain("bg-sticky-yellow");

  // Close button.
  document.body.focus();
  fireEvent.click(within(dialog).getByRole("button", { name: closeLabel }));
  expect(dialog.hasAttribute("open")).toBe(false);
  expect(document.activeElement).toBe(noteButton());

  // Esc: the browser closes a modal dialog and fires `close` (jsdom: close()).
  fireEvent.click(noteButton());
  expect(dialog.hasAttribute("open")).toBe(true);
  document.body.focus();
  act(() => dialog.close());
  expect(dialog.hasAttribute("open")).toBe(false);
  expect(document.activeElement).toBe(noteButton());
});

test("the 'View original certificate' button is still there and still opens its dialog", () => {
  render(<SceneFour reducedMotion={false} />);
  fireEvent.click(screen.getByRole("button", { name: certificateImage.buttonLabel }));
  expect(document.querySelectorAll("dialog")[0].hasAttribute("open")).toBe(true);
});

test("the button sits under the two cards and cannot cover them (it is inside the photo layer)", () => {
  render(<SceneFour reducedMotion={false} />);
  const box = document.querySelector("[data-board-box]") as HTMLElement;
  expect(box.contains(noteButton())).toBe(true);
  expect(box.contains(document.querySelector("[data-story-card]"))).toBe(false);
  expect(box.contains(document.querySelector("[data-chapter-card]"))).toBe(false);
});

test("with reduced motion the button is there at once, not inert, with a still ring and no GSAP", () => {
  render(<SceneFour reducedMotion />);
  expect(noteButton().hasAttribute("inert")).toBe(false);
  expect(noteButton().className).not.toContain("invisible");
  expect(noteButton().querySelector("span")).toBeTruthy();
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  fireEvent.click(noteButton());
  expect(document.querySelectorAll("dialog")[1].hasAttribute("open")).toBe(true);
});

test("the details page does not show the note", () => {
  expect(readFileSync("app/details/page.tsx", "utf8")).not.toMatch(/stickyNote/);
});
