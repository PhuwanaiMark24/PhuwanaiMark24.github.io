// The game story dialog with REAL GSAP inside React Strict Mode (what `next dev`
// does: mount, clean up, mount again). The GSAP clock is moved by hand, so the
// curtain, the captions and the 10 second count can be walked through.
import { StrictMode, forwardRef, useRef, useState, type Ref } from "react";
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import StoryDialog from "@/components/story/StoryDialog";
import { story, typeStepSeconds } from "@/components/story/motion";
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
// The typing of any caption is over by then (it never takes longer than typeMaxSec).
const captionWhole = story.caption.delaySeconds + story.caption.typeMaxSec + 0.1;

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
    run(captionWhole);
    const captions = document.querySelectorAll<HTMLElement>("[data-story-caption]");
    expect(seen(captions[0])).toBe(true);
    expect(captions[0].style.opacity).toBe("1");
  });

  test(`${label}: a press goes to picture 2 with its caption, and with no press it goes by itself after 10 seconds`, () => {
    render(wrap(<Harness />));
    fireEvent.click(screen.getByText("open story"));
    run(curtainSeconds + captionWhole);
    run(story.clickDebounceMs / 1000 + 0.05);
    fireEvent.click(stage());
    expect(counter().textContent).toBe("2 / 11");
    run(captionWhole);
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
  run(captionWhole);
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
    run(captionWhole);
    expect(counter().textContent).toBe(`${next + 1} / ${stainedFrames.length}`);
    expect(captions().filter(inView)).toHaveLength(1);
    expect(inView(captions()[next])).toBe(true);
    const own = reveals(captions()[next]).filter((call) => (call[1] as gsap.TweenVars).delay === story.caption.delaySeconds - story.caption.plateSeconds / 2);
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
  act(() => void vi.advanceTimersByTime((story.caption.delaySeconds + story.caption.typeMaxSec + 1.1) * 1000));
  const caption = document.querySelector("[data-story-caption]") as HTMLElement;
  expect(seen(caption)).toBe(true);
  expect(caption.style.opacity).toBe("1");
  // The fail-safe shows the whole sentence: no letter is left hidden.
  const letters = Array.from(caption.querySelectorAll<HTMLElement>("[data-char]"));
  expect(letters.length).toBeGreaterThan(0);
  expect(letters.every((letter) => seen(letter) && letter.style.opacity === "1")).toBe(true);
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

// ---- The typewriter (real GSAP, Strict Mode) ----
const lettersOf = (caption: HTMLElement) => Array.from(caption.querySelectorAll<HTMLElement>("[data-char]"));
const shownLetters = (caption: HTMLElement) =>
  lettersOf(caption).filter((letter) => letter.style.visibility !== "hidden" && letter.style.opacity !== "0");
const plain = (text: string) => text.replace(/ /g, "");

// One test for each picture (not one test that walks through all 11). Every
// letter of a caption is a DOM element that GSAP restyles on every frame, which
// is heavy in jsdom: the walk through all 11 took about 1.5 s on a quiet machine
// and went over the 5 s limit on a busy one. The clock is fake, so the length of
// each test is only the work, and one picture is about a tenth of it.
test.each(stainedFrames.map((frame, position) => [position + 1, position] as const))(
  "typewriter: the letters of picture %i come one by one, in order, until the whole sentence is there (Strict Mode)",
  (_number, position) => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  run(curtainSeconds);
  // Get to the picture with presses, one by one.
  for (let step = 0; step < position; step += 1) {
    run(story.clickDebounceMs / 1000 + 0.05);
    fireEvent.click(stage());
  }
  expect(counter().textContent).toBe(`${position + 1} / 11`);
  {
    const caption = document.querySelectorAll<HTMLElement>("[data-story-caption]")[position];
    const letters = lettersOf(caption);
    expect(letters.map((letter) => letter.textContent).join("")).toBe(plain(stainedFrames[position].caption));
    // Just before the typing starts every letter is hidden...
    run(story.caption.delaySeconds - 0.05);
    expect(shownLetters(caption)).toHaveLength(0);
    // ...part way, some are shown, always the first ones...
    run(0.05 + 0.2);
    const part = shownLetters(caption).length;
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(letters.length);
    expect(shownLetters(caption)).toEqual(letters.slice(0, part));
    // ...and after the limit the whole sentence is there.
    run(story.caption.typeMaxSec);
    expect(shownLetters(caption)).toHaveLength(letters.length);
    // The ten seconds count from now, not before.
    run(story.autoAdvanceSec - 0.5);
    expect(counter().textContent).toBe(`${position + 1} / 11`);
    run(1);
    if (position < stainedFrames.length - 1) expect(counter().textContent).toBe(`${position + 2} / 11`);
  }
  },
);

test("typewriter: the typing never takes longer than the limit and the step shrinks for a long sentence", () => {
  expect(story.caption.typeCharSec).toBe(0.02);
  expect(story.caption.typeMaxSec).toBe(2.0);
  expect(typeStepSeconds(10)).toBe(story.caption.typeCharSec);
  for (const frame of stainedFrames) {
    const count = plain(frame.caption).length;
    const total = typeStepSeconds(count) * (count - 1) + story.caption.charFadeSec;
    expect(total).toBeLessThanOrEqual(story.caption.typeMaxSec + 1e-9);
  }
  expect(typeStepSeconds(500)).toBeLessThan(story.caption.typeCharSec);
});

test("typewriter: a press in the middle of the typing goes on at once and kills the old typing; the new caption types alone", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  run(curtainSeconds);
  run(story.caption.delaySeconds + 0.3);
  const captions = document.querySelectorAll<HTMLElement>("[data-story-caption]");
  expect(shownLetters(captions[0]).length).toBeGreaterThan(0);
  fireEvent.click(stage());
  expect(counter().textContent).toBe("2 / 11");
  // The old typing was killed: nothing of it keeps running on the old letters.
  const tweens = gsap.getTweensOf(lettersOf(captions[0]));
  expect(tweens.filter((tween) => tween.isActive())).toHaveLength(0);
  run(story.caption.delaySeconds + story.caption.typeMaxSec + 0.1);
  expect(shownLetters(captions[1])).toHaveLength(lettersOf(captions[1]).length);
  expect(seen(captions[1])).toBe(true);
});

test("typewriter: closing in the middle of the typing leaves no letter hidden, and opening again starts clean", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  const opener = screen.getByText("open story");
  fireEvent.click(opener);
  run(curtainSeconds);
  run(story.caption.delaySeconds + 0.3);
  const caption = document.querySelector("[data-story-caption]") as HTMLElement;
  expect(shownLetters(caption).length).toBeLessThan(lettersOf(caption).length);
  fireEvent.click(closeButton());
  run(story.closeSeconds + 0.1);
  expect(document.querySelector("[data-story-root]")).toBeNull();
  // The body is gone; its tweens are dead, and nothing is left running.
  expect(gsap.getTweensOf(lettersOf(caption)).filter((tween) => tween.isActive())).toHaveLength(0);
  fireEvent.click(opener);
  run(curtainSeconds);
  run(captionWhole);
  const again = document.querySelector("[data-story-caption]") as HTMLElement;
  expect(shownLetters(again)).toHaveLength(lettersOf(again).length);
});

test("typewriter: a screen reader gets the sentence once (the live region); the typed letters are hidden from it", () => {
  render(
    <StrictMode>
      <Harness />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  run(curtainSeconds + captionWhole);
  const live = document.querySelector("[data-story-live]") as HTMLElement;
  expect(live.closest(".sr-only")).toBeTruthy();
  expect(live.textContent).toBe(`Scene 1 of 11. ${stainedFrames[0].caption}`);
  for (const caption of document.querySelectorAll<HTMLElement>("[data-story-caption]")) {
    expect(caption.getAttribute("aria-hidden")).toBe("true");
  }
  // The visible text is the same sentence, once, in the shown caption.
  const shown = document.querySelector("[data-story-caption]:not(.invisible)") as HTMLElement;
  expect(shown.textContent).toBe(stainedFrames[0].caption);
  // No other element outside the hidden captions repeats the sentence.
  const copies = Array.from(document.querySelectorAll("dialog *")).filter(
    (element) => element.children.length === 0 && element.textContent?.includes(stainedFrames[0].caption),
  );
  expect(copies).toHaveLength(1);
});

test("typewriter: with reduced motion the whole sentence is there at once, no typing, no hidden letters", () => {
  const toSpy = vi.spyOn(gsap, "to");
  render(
    <StrictMode>
      <Harness reduced />
    </StrictMode>,
  );
  fireEvent.click(screen.getByText("open story"));
  const caption = document.querySelector("[data-story-caption]") as HTMLElement;
  expect(caption.className).not.toContain("invisible");
  expect(shownLetters(caption)).toHaveLength(lettersOf(caption).length);
  expect(caption.textContent).toBe(stainedFrames[0].caption);
  expect(toSpy).not.toHaveBeenCalled();
  toSpy.mockRestore();
});
