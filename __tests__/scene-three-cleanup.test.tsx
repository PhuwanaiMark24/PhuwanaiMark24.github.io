// Real GSAP (not mocked): scene 3 reads the stage's size inside functions that
// GSAP calls, also while it REVERTS the timeline in the effect's cleanup, when
// React has already set the refs to null. It must not throw there.
import { StrictMode, forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { beforeAll, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import SceneThree from "@/components/story/SceneThree";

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

window.matchMedia = vi.fn().mockReturnValue({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

test("leaving the page reverts the scene without throwing", () => {
  const view = render(<SceneThree reducedMotion={false} />);
  expect(() => view.unmount()).not.toThrow();
});

test("Strict Mode leaves no timeline behind", () => {
  const view = render(
    <StrictMode>
      <SceneThree reducedMotion={false} />
    </StrictMode>,
  );
  expect(document.querySelector("[data-shelf-stage]")).toBeTruthy();
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test("switching to reduced motion and back cleans up without throwing", () => {
  const view = render(<SceneThree reducedMotion={false} />);
  expect(() => view.rerender(<SceneThree reducedMotion={true} />)).not.toThrow();
  expect(() => view.rerender(<SceneThree reducedMotion={false} />)).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
});

// The dialogs hand elements to GSAP too (the photo moves, the cover). Leaving
// the page with one open, in the middle of a move, must revert them all without
// reading a ref that React has already set to null.
test("Strict Mode with both dialogs used and the page left in the middle of a move leaves no tween behind", () => {
  const view = render(
    <StrictMode>
      <SceneThree reducedMotion={false} />
    </StrictMode>,
  );
  // Real GSAP hides the frame buttons until the scroll reaches them, so the
  // button is found by its data attribute, not by its role.
  fireEvent.click(document.querySelector("[data-frame-button]") as HTMLElement);
  fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
  fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);

  const second = render(
    <StrictMode>
      <SceneThree reducedMotion={false} />
    </StrictMode>,
  );
  fireEvent.click(document.querySelector("[data-reading-card] button") as HTMLElement);
  expect(() => second.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test("the scene and the dialogs never read a ref inside a function GSAP calls", () => {
  // GSAP calls function values and `invalidateOnRefresh` functions again while it
  // reverts, when React has already set every ref to null. So the files keep the
  // elements in variables and only those variables are used inside GSAP's code.
  for (const file of ["SceneThree", "StoryDialog", "PhotoGalleryDialog", "BookDialog"]) {
    const source = readFileSync(`components/story/${file}.tsx`, "utf8");
    // The body of every `gsap.context(() => { ... })`, found by counting braces.
    const bodies: string[] = [];
    for (let at = source.indexOf("gsap.context("); at !== -1; at = source.indexOf("gsap.context(", at + 1)) {
      const open = source.indexOf("{", at);
      let depth = 0;
      let end = open;
      for (; end < source.length; end += 1) {
        if (source[end] === "{") depth += 1;
        if (source[end] === "}") depth -= 1;
        if (depth === 0) break;
      }
      bodies.push(source.slice(open, end));
    }
    expect(bodies.length, file).toBeGreaterThan(0);
    // The scroll trigger may name the track (it is not read again on a revert).
    const reads = bodies.flatMap((body) => [...body.matchAll(/(\w+Ref)\.current/g)].map((match) => match[1]));
    expect(reads.filter((name) => name !== "trackRef"), file).toEqual([]);
  }
});

// The game story dialog uses real GSAP here (Strict Mode runs every effect twice).
// Opening, closing and opening again must leave no tween behind, and leaving the
// page in the middle of the curtain must not read a ref that React has cleared.
test("Strict Mode: the game story opens, closes and opens again, and leaving mid-move leaves no tween behind", () => {
  const view = render(
    <StrictMode>
      <SceneThree reducedMotion={false} />
    </StrictMode>,
  );
  const open = () => fireEvent.click(document.querySelector("[data-controller-button]") as HTMLElement);
  open();
  expect(document.querySelector("[data-story-root]")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Show picture 3 of 11" }));
  fireEvent.click(screen.getByRole("button", { name: "Show picture 4 of 11" }));
  // Press X: a short fade starts (real GSAP), then the dialog is left open on purpose and reopened by hand.
  const dialog = document.querySelector('dialog[aria-label="The game story"]') as HTMLDialogElement;
  act(() => dialog.close());
  expect(document.querySelector("[data-story-root]")).toBeNull();
  open();
  // A new opening starts again at picture 1 with a curtain.
  expect(document.querySelector("[data-story-counter]")?.textContent).toBe("1 / 11");
  expect(document.querySelector("[data-story-curtain='left']")).toBeTruthy();
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});
