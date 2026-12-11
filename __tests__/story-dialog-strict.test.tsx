// The game story dialog with REAL GSAP inside React Strict Mode (what `next dev`
// does: mount, clean up, mount again). The GSAP clock is moved by hand, so the
// curtain, the captions and the 10 second count can be walked through.
import { StrictMode, forwardRef, useRef, useState, type Ref } from "react";
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import StoryDialog from "@/components/story/StoryDialog";
import { story } from "@/components/story/motion";
import { stainedFrames, stainedLabels, stainedQuote } from "@/content/story";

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
beforeEach(() => {
  vi.useFakeTimers();
  gsap.ticker.lagSmoothing(0);
});
afterEach(() => {
  vi.useRealTimers();
});

function Harness({ reduced = false }: { reduced?: boolean }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={opener}
        onClick={() => setOpen(true)}
      >
        open story
      </button>
      <StoryDialog
        frames={stainedFrames}
        quote={stainedQuote}
        labels={stainedLabels}
        open={open}
        warm
        reducedMotion={reduced}
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
      />
    </>
  );
}

// Move both clocks: GSAP's own and the timers.
const run = (secondsToRun: number) =>
  act(() => {
    gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + secondsToRun);
    vi.advanceTimersByTime(secondsToRun * 1000);
  });
const stage = () => document.querySelector("[data-story-advance]") as HTMLElement;
const counter = () => document.querySelector("[data-story-counter]") as HTMLElement;
const closeButton = () => screen.getByRole("button", { name: stainedLabels.close });
const dialog = () => document.querySelector("dialog") as HTMLDialogElement;
const curtainSeconds = story.fadeInSeconds + story.curtain.seconds + 0.1;

// Visible to a person: no hidden visibility or zero opacity on it or above it.
function seen(element: Element | null) {
  for (let node = element; node; node = node.parentElement) {
    const style = (node as HTMLElement).style;
    if (style.visibility === "hidden" || style.opacity === "0" || style.pointerEvents === "none") return false;
  }
  return true;
}

for (const strict of [false, true]) {
  const label = strict ? "in Strict Mode" : "without Strict Mode";
  const wrap = (node: React.ReactNode) => (strict ? <StrictMode>{node}</StrictMode> : node);

  test(`${label}: after the curtain the controls, counter and first caption can be seen and used`, () => {
    render(wrap(<Harness />));
    fireEvent.click(screen.getByText("open story"));
    run(curtainSeconds);
    expect(document.querySelector("[data-story-curtain]")).toBeNull();
    expect(seen(dialog())).toBe(true);
    expect(seen(stage())).toBe(true);
    expect(seen(closeButton())).toBe(true);
    expect(seen(counter())).toBe(true);
    expect(counter().textContent).toBe("1 / 11");
    run(story.caption.delaySeconds + story.caption.inSeconds + 0.1);
    const captions = document.querySelectorAll<HTMLElement>("[data-story-caption]");
    expect(seen(captions[0])).toBe(true);
    expect(captions[0].style.opacity).toBe("1");
  });

  test(`${label}: a press goes to picture 2 with its caption, and with no press it goes by itself after 10 seconds`, () => {
    render(wrap(<Harness />));
    fireEvent.click(screen.getByText("open story"));
    run(curtainSeconds + story.caption.delaySeconds + story.caption.inSeconds + 0.1);
    run(story.clickDebounceMs / 1000 + 0.05);
    fireEvent.click(stage());
    expect(counter().textContent).toBe("2 / 11");
    run(story.caption.delaySeconds + story.caption.inSeconds + 0.1);
    const captions = document.querySelectorAll<HTMLElement>("[data-story-caption]");
    expect(seen(captions[1])).toBe(true);
    // No press: 10 seconds after the caption is whole, picture 3.
    run(story.autoAdvanceSec - 0.5);
    expect(counter().textContent).toBe("2 / 11");
    run(1);
    expect(counter().textContent).toBe("3 / 11");
  });

  test(`${label}: the close button closes it and the focus goes back to the opener; opening again starts clean`, () => {
    render(wrap(<Harness />));
    const opener = screen.getByText("open story");
    fireEvent.click(opener);
    run(curtainSeconds);
    fireEvent.click(closeButton());
    run(story.closeSeconds + 0.1);
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(opener);
    fireEvent.click(opener);
    run(curtainSeconds);
    expect(counter().textContent).toBe("1 / 11");
    expect(seen(closeButton())).toBe(true);
    expect(seen(stage())).toBe(true);
  });
}

test("each caption is revealed once: the first one is not in view while the curtain opens, and it plays one time", () => {
  const toSpy = vi.spyOn(gsap, "to");
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  const captions = () => Array.from(document.querySelectorAll<HTMLElement>("[data-story-caption]"));
  // The curtain is still closing or opening: no caption is in view yet (this was
  // the cause of the first caption showing twice: seen, hidden, then played in).
  const inView = (element: HTMLElement) => seen(element) && !element.className.split(" ").includes("invisible");
  expect(captions().filter(inView)).toHaveLength(0);
  run(story.fadeInSeconds + story.curtain.seconds * 0.5);
  expect(captions().filter(inView)).toHaveLength(0);

  run(curtainSeconds);
  run(story.caption.delaySeconds + story.caption.inSeconds + 0.1);
  expect(captions().filter(inView)).toHaveLength(1);
  const first = captions()[0];
  // Its reveal was started once (Strict Mode's second run reverted the first).
  const reveals = (element: HTMLElement) =>
    toSpy.mock.calls.filter((call) => call[0] === element && (call[1] as gsap.TweenVars).autoAlpha === 1);
  expect(reveals(first).length).toBeGreaterThanOrEqual(1);
  const afterFirst = reveals(first).length;
  run(story.autoAdvanceSec - 1);
  expect(reveals(first)).toHaveLength(afterFirst);

  // Every following frame: one picture, one caption in view, one reveal.
  for (let next = 1; next < stainedFrames.length; next += 1) {
    run(story.clickDebounceMs / 1000 + 0.05);
    fireEvent.click(stage());
    run(story.caption.delaySeconds + story.caption.inSeconds + 0.1);
    expect(counter().textContent).toBe(`${next + 1} / ${stainedFrames.length}`);
    expect(captions().filter(inView)).toHaveLength(1);
    expect(inView(captions()[next])).toBe(true);
    const own = reveals(captions()[next]).filter((call) => (call[1] as gsap.TweenVars).delay === story.caption.delaySeconds);
    expect(own).toHaveLength(1);
  }
  toSpy.mockRestore();
});

test("the close button is visible and can be pressed at once, while the curtain is still closed", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  run(story.fadeInSeconds + 0.1);
  expect(seen(closeButton())).toBe(true);
  const curtain = document.querySelector("[data-story-curtain]") as HTMLElement;
  // The curtain lets the pointer through, and the close button is above it.
  expect(curtain.className).toContain("pointer-events-none");
  expect(closeButton().className).toContain("z-30");
  expect(curtain.className).toContain("z-20");
});

test("Esc (the dialog's cancel) in the middle of the curtain closes it cleanly and it can be opened again", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  run(0.8);
  act(() => void dialog().close());
  run(0.1);
  expect(document.querySelector("[data-story-root]")).toBeNull();
  expect(dialog().style.opacity).not.toBe("0");
  fireEvent.click(screen.getByText("open story"));
  run(curtainSeconds);
  expect(seen(closeButton())).toBe(true);
  expect(counter().textContent).toBe("1 / 11");
});

test("fail-safe: if the GSAP clock stops, the controls and the first caption still come", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  // Only the timers move; GSAP's clock does not.
  act(() => void vi.advanceTimersByTime((story.fadeInSeconds + story.curtain.seconds + 1.2) * 1000));
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
  expect(seen(dialog())).toBe(true);
  expect(seen(stage())).toBe(true);
  act(() => void vi.advanceTimersByTime(3000));
  const caption = document.querySelector("[data-story-caption]") as HTMLElement;
  expect(seen(caption)).toBe(true);
  expect(caption.style.opacity).toBe("1");
});

test("with reduced motion there is no curtain and everything is ready at once", () => {
  render(
    <StrictMode>
      <Harness reduced />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
  expect(seen(stage())).toBe(true);
  expect(seen(counter())).toBe(true);
  expect(seen(closeButton())).toBe(true);
  fireEvent.click(stage());
  expect(counter().textContent).toBe("2 / 11");
});

test("the decoration never takes the pointer, and the pictures sit in their own stack under the controls", () => {
  const source = readFileSync("components/story/StoryDialog.tsx", "utf8");
  // The pictures layer is its own stacking context, so a picture's z-index (set
  // for the cross fade) can never rise above the buttons.
  expect(source).toMatch(/data-story-pictures\s*className=\{`absolute inset-0 z-0 isolate/);
  expect(source).toMatch(/data-story-advance[\s\S]*?className="absolute inset-0 z-10/);
  expect(source).toMatch(/pointer-events-none absolute inset-x-0 bottom-24 z-10/);
  expect(source).toMatch(/pointer-events-none absolute inset-x-4 bottom-4 z-10/);
  expect(source).toMatch(/absolute right-4 top-4 z-30/);
  void stainedFrames;
});
