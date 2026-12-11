// The signature in the note's dialog, with real GSAP in Strict Mode.
import { StrictMode, forwardRef, type Ref } from "react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { gsap } from "gsap";
import NoteDialog from "@/components/story/NoteDialog";
import { noteSignature } from "@/components/story/motion";
import { stickyNote } from "@/content/story";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; width: number; height: number; className?: string; unoptimized?: boolean },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        width={props.width}
        height={props.height}
        className={props.className}
        data-unoptimized={String(props.unoptimized)}
      />
    );
  }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  vi.useFakeTimers();
  gsap.ticker.lagSmoothing(0);
});
afterEach(() => {
  vi.useRealTimers();
});

const run = (seconds: number) =>
  act(() => {
    gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + seconds);
    vi.advanceTimersByTime(seconds * 1000);
  });
const mount = (reduced: boolean) =>
  render(
    <StrictMode>
      <NoteDialog open reducedMotion={reduced} onClose={() => {}} />
    </StrictMode>,
  );
const signature = () => document.querySelector("[data-note-signature]") as HTMLElement;
const picture = () => document.querySelector("[data-note-signature] img") as HTMLImageElement;

test("the data: right file, real size, alt, no colon, and only the transparent ink version is in the repo", () => {
  const { signature: data } = stickyNote;
  expect(data.src).toBe("/story/signature-ink.webp");
  expect(data.alt).toBe("Signature of Phuwanai");
  expect(data.alt).not.toContain(":");
  expect(data.width).toBe(1200);
  expect(data.height).toBe(560);
  expect(existsSync("public/story/signature-ink.webp")).toBe(true);
  expect(statSync("public/story/signature-ink.webp").size).toBeLessThan(50 * 1024);
  expect(existsSync("public/story/signature.webp")).toBe(false);
  // Only the note's dialog shows it (not the details page).
  expect(readFileSync("app/details/page.tsx", "utf8")).not.toMatch(/signature/i);
});

test("the dialog shows the picture under the words: unoptimized, real size, right aligned, no frame, blended into the paper", () => {
  mount(true);
  expect(picture().getAttribute("src")).toBe(stickyNote.signature.src);
  expect(picture().getAttribute("alt")).toBe(stickyNote.signature.alt);
  expect(picture().getAttribute("width")).toBe("1200");
  expect(picture().getAttribute("height")).toBe("560");
  expect(picture().getAttribute("data-unoptimized")).toBe("true");
  expect(picture().className).toContain("mix-blend-multiply");
  expect(picture().className).not.toMatch(/border|shadow|bg-|rounded/);
  expect(signature().className).toContain("ml-auto");
  expect(signature().className).toMatch(/w-1\/2/);
  expect(signature().className).toMatch(/md:w-1\/3/);
  // It comes after the words.
  const words = document.querySelector("dialog p") as HTMLElement;
  expect(words.textContent).toBe(stickyNote.text);
  expect(words.compareDocumentPosition(signature()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("reduced motion: shown at once, no GSAP", () => {
  const to = vi.spyOn(gsap, "to");
  mount(true);
  expect(signature().style.visibility).toBe("");
  expect(signature().style.opacity).toBe("");
  expect(to).not.toHaveBeenCalled();
  to.mockRestore();
});

test("with motion (Strict Mode): hidden at first, fades in after the words, and is whole at the end", () => {
  mount(false);
  expect(signature().style.visibility).toBe("hidden");
  run(noteSignature.delay - 0.1);
  expect(signature().style.visibility).toBe("hidden");
  run(noteSignature.seconds / 2 + 0.1);
  expect(Number(signature().style.opacity)).toBeGreaterThan(0);
  expect(Number(signature().style.opacity)).toBeLessThan(1);
  run(noteSignature.seconds);
  expect(signature().style.opacity).toBe("1");
  expect(signature().style.visibility).toBe("inherit");
});

test("fail-safe: if the GSAP clock stops, the signature is still shown", () => {
  mount(false);
  act(() => void vi.advanceTimersByTime((noteSignature.delay + noteSignature.seconds + 1.1) * 1000));
  expect(signature().style.opacity).toBe("1");
  expect(signature().style.visibility).not.toBe("hidden");
});

test("closing in the middle leaves nothing hidden, and the timers are gone", () => {
  const view = mount(false);
  run(noteSignature.delay + 0.1);
  const element = signature();
  view.unmount();
  expect(gsap.getTweensOf(element)).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
  expect(element.style.visibility).not.toBe("hidden");
});
