// The game story layer (tickets 21 and 27), with GSAP mocked: what it renders,
// what it asks GSAP to do, the Skip button and the loading of the pictures.
// The scrolling itself is checked in a real browser (scripts/check-browser.mjs).
import { beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import StainedStory from "@/components/story/StainedStory";
import {
  shelfLayerTimes,
  stained,
  stainedFrameFullAt,
  stainedFramesToLoad,
  stainedQuoteAt,
  stainedSkipTop,
  stainedTotalVh,
} from "@/components/story/motion";
import { stainedFrames, stainedLabels, stainedQuote } from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  registerPlugin: vi.fn(),
  set: vi.fn(),
  timeline: vi.fn(),
}));
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: vi.fn() };
    },
    set: gsapMock.set,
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

type Step = { target: unknown; vars: Record<string, unknown>; at: number; kind: "to" | "set" };
let steps: Step[] = [];
let config: { scrollTrigger: Record<string, (...args: unknown[]) => unknown> } | null = null;
let onUpdate: (() => void) | null = null;
let time = 0;

beforeEach(() => {
  steps = [];
  config = null;
  onUpdate = null;
  time = 0;
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((given: typeof config) => {
    config = given;
    const recorder = {
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "to", target, vars, at });
        return recorder;
      },
      set: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "set", target, vars, at });
        return recorder;
      },
      eventCallback: (_name: string, callback: () => void) => {
        onUpdate = callback;
      },
      time: () => time,
    };
    return recorder;
  });
});

function renderLayer(extra: { reducedMotion?: boolean; onCoveringChange?: (covering: boolean) => void } = {}) {
  return render(
    <div data-shelf-track>
      <StainedStory
        frames={stainedFrames}
        quote={stainedQuote}
        labels={stainedLabels}
        reducedMotion={extra.reducedMotion ?? false}
        onCoveringChange={extra.onCoveringChange}
      />
    </div>,
  );
}
// Tell the layer the Visitor has scrolled to this many vh after its start.
function scrollTo(vh: number) {
  const total = stained.preloadVh + stainedTotalVh(stainedFrames.length);
  act(() => {
    config!.scrollTrigger.onUpdate({ progress: (vh + stained.preloadVh) / total });
  });
}

test("the words are exactly the Owner's confirmed closing quote, one string per line", () => {
  expect(stainedQuote).toEqual([
    "The story seems to have ended, and every wish has come true.",
    "But for me and my partner, it is only just beginning.",
  ]);
  expect(stainedLabels.skip).toBe("Skip the game story");
  for (const text of [...stainedQuote, ...stainedLabels.skip, ...stainedFrames.map((frame) => frame.desc)]) {
    expect(text).not.toContain(":");
  }
});

test("eleven frames in story order, every picture decorative (empty alt), mounted once loading reaches them", () => {
  renderLayer();
  const slots = document.querySelectorAll("[data-stained-frame]");
  expect(slots).toHaveLength(11);
  // Nothing is fetched until the scroll gets near.
  expect(document.querySelectorAll("img")).toHaveLength(0);
  scrollTo(stained.enterVh + 10 * (stained.holdVh + stained.crossVh));
  const images = Array.from(document.querySelectorAll("img"));
  expect(images.map((image) => image.getAttribute("src"))).toEqual(stainedFrames.map((frame) => frame.src));
  for (const image of images) expect(image.getAttribute("alt")).toBe("");
  // Each picture is in its own slot, in order.
  slots.forEach((slot, index) => expect(slot.querySelector("img")?.getAttribute("src")).toBe(stainedFrames[index].src));
});

test("the pictures are fetched only near the time they are needed", () => {
  renderLayer();
  scrollTo(-stained.preloadVh - 50);
  expect(document.querySelectorAll("img")).toHaveLength(0);
  scrollTo(-stained.preloadVh + 5);
  expect(document.querySelectorAll("img")).toHaveLength(stained.firstLoad);
  scrollTo(stainedFrameFullAt(3));
  expect(document.querySelectorAll("img")).toHaveLength(stainedFramesToLoad(stainedFrameFullAt(3), 11));
  // Scrolling back never unmounts a picture (it would be fetched again).
  const before = document.querySelectorAll("img").length;
  scrollTo(0);
  expect(document.querySelectorAll("img")).toHaveLength(before);
});

test("which pictures to load is a pure function of the scroll", () => {
  const f = (vh: number) => stainedFramesToLoad(vh, 11);
  expect(f(-stained.preloadVh - 1)).toBe(0);
  expect(f(-stained.preloadVh)).toBe(0); // the first view of the page (progress 0) fetches nothing
  expect(f(-stained.preloadVh + 1)).toBe(2); // frames 1 and 2 when the Visitor gets near
  expect(f(-1)).toBe(2);
  expect(f(0)).toBe(3); // on frame 1: it and two ahead
  expect(f(stained.enterVh + stained.holdVh - 1)).toBe(3);
  expect(f(stained.enterVh + stained.holdVh)).toBe(4); // frame 2 starts to fade in
  expect(f(stainedFrameFullAt(5))).toBe(Math.floor(5 + 1 + stained.ahead) + 0); // frame 6 is on screen: it and two ahead
  expect(f(stainedFrameFullAt(8))).toBe(11);
  expect(f(10000)).toBe(11);
  // Never goes down as the scroll goes on, and never past the last picture.
  let last = 0;
  for (let vh = -stained.preloadVh; vh <= stainedTotalVh(11); vh += 5) {
    const now = f(vh);
    expect(now).toBeGreaterThanOrEqual(last);
    expect(now).toBeLessThanOrEqual(11);
    last = now;
  }
});

test("the story is in words in a screen reader list, outside the hidden layer", () => {
  renderLayer();
  const words = document.querySelector("[data-stained-words]") as HTMLElement;
  expect(words.className).toContain("sr-only");
  expect(document.querySelector("[data-stained-layer]")?.contains(words)).toBe(false);
  const items = Array.from(words.querySelectorAll("li")).map((item) => item.textContent);
  expect(items).toEqual(stainedFrames.map((frame) => frame.desc));
  expect(items).toHaveLength(11);
  expect(words.textContent).toContain(stainedQuote.join(" "));
});

test("the quote is two lines of real text, letter for letter from content", () => {
  renderLayer();
  const lines = Array.from(document.querySelectorAll("[data-stained-line]"));
  expect(lines.map((line) => line.textContent)).toEqual(stainedQuote);
  // The big serif font of the story layer, and light text on the dark picture.
  for (const line of lines) {
    expect(line.className).toContain("font-display");
    expect(line.className).toContain("text-paper");
  }
  // The visual layer is hidden from a screen reader (the words section says it).
  expect(lines[0].closest("[aria-hidden='true']")).toBeTruthy();
});

test("the layer starts hidden and fades in and out; the Skip button lives inside it, so it shows only then", () => {
  renderLayer();
  const layer = document.querySelector("[data-stained-layer]") as HTMLElement;
  const hidden = gsapMock.set.mock.calls.find((call) => call[0] === layer);
  expect(hidden?.[1]).toEqual({ autoAlpha: 0 });
  const total = stainedTotalVh(11);
  const fades = steps.filter((step) => step.target === layer);
  expect(fades.map((step) => [step.vars.autoAlpha, step.at])).toEqual([
    [1, stained.preloadVh],
    [0, stained.preloadVh + total - stained.exitVh],
  ]);
  expect(layer.contains(screen.getByRole("button", { name: "Skip the game story" }))).toBe(true);
  expect(layer.querySelectorAll("button, a, [tabindex]")).toHaveLength(1);
});

test("pictures cross fade one over the other, the one two back is hidden, and each grows slowly", () => {
  renderLayer();
  const slots = Array.from(document.querySelectorAll("[data-stained-frame]"));
  const zooms = Array.from(document.querySelectorAll("[data-stained-zoom]"));
  // Frame 2 fades in over `crossVh`, ending where it is whole.
  const second = steps.find((step) => step.target === slots[1])!;
  expect(second.vars.autoAlpha).toBe(1);
  expect(second.vars.duration).toBe(stained.crossVh);
  expect(second.at + stained.crossVh).toBe(stained.preloadVh + stainedFrameFullAt(1));
  // Frame 1 goes (a `set`) when frame 3 is whole.
  const goes = steps.find((step) => step.kind === "set" && step.target === slots[0])!;
  expect(goes.vars).toEqual({ autoAlpha: 0 });
  expect(goes.at).toBe(stained.preloadVh + stainedFrameFullAt(2));
  // Frames 2 to 11 start hidden, frame 1 does not.
  const start = gsapMock.set.mock.calls.find((call) => Array.isArray(call[0]) && call[0].length === 10)!;
  expect(start[0]).toEqual(slots.slice(1));
  // Every picture grows to the zoom and never below 1, so no edge shows.
  expect(stained.zoom).toBeGreaterThan(1);
  expect(stained.zoom).toBeLessThanOrEqual(1.1);
  for (const zoom of zooms) {
    expect(steps.find((step) => step.target === zoom)?.vars.scale).toBe(stained.zoom);
  }
});

test("the quote: the picture darkens, line 1 comes, a pause, line 2 comes, a long rest, then the layer fades out", () => {
  renderLayer();
  const quoteAt = stained.preloadVh + stainedQuoteAt(11);
  const dim = steps.find((step) => step.target === document.querySelector("[data-stained-dim]"))!;
  expect(dim.vars.opacity).toBe(stained.quote.dim);
  expect(dim.at).toBe(quoteAt);
  const [one, two] = Array.from(document.querySelectorAll("[data-stained-line]")).map((line) =>
    steps.find((step) => step.target === line)!,
  );
  expect(one.vars).toMatchObject({ autoAlpha: 1, y: 0 });
  expect(two.vars).toMatchObject({ autoAlpha: 1, y: 0 });
  const pause = two.at - (one.at + stained.quote.lineVh);
  expect(pause).toBeGreaterThan(0);
  const rest = stained.preloadVh + stainedTotalVh(11) - stained.exitVh - (two.at + stained.quote.lineVh);
  expect(rest).toBeGreaterThanOrEqual(50);
  expect(rest).toBeLessThanOrEqual(70);
});

test("the stretch is at most about 600vh and nothing rests more than 40vh except the quote", () => {
  const total = stainedTotalVh(11);
  expect(total).toBe(550);
  expect(total).toBeLessThanOrEqual(600);
  // Between two pictures something is always moving: rest + cross <= 40vh.
  expect(stained.holdVh + stained.crossVh).toBeLessThanOrEqual(40);
  expect(stained.quote.dimVh).toBeLessThanOrEqual(40);
});

test("the layer tells the scene when it covers the shelf, and when it stops", () => {
  const changes: boolean[] = [];
  renderLayer({ onCoveringChange: (covering) => changes.push(covering) });
  time = 0;
  act(() => onUpdate!());
  expect(changes).toEqual([]);
  time = stained.preloadVh + 5;
  act(() => onUpdate!());
  time = stained.preloadVh + 100;
  act(() => onUpdate!());
  expect(changes).toEqual([true]); // told once, not on every step
  time = stained.preloadVh + stainedTotalVh(11);
  act(() => onUpdate!());
  expect(changes).toEqual([true, false]);
});

test("the Skip button scrolls to the end of the fade-out, gliding", () => {
  const scrollSpy = vi.fn();
  window.scrollTo = scrollSpy as unknown as typeof window.scrollTo;
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, value: 800 });
  renderLayer();
  const button = screen.getByRole("button", { name: "Skip the game story" });
  // A thumb or a finger: at least 44 CSS px (min-h-12 and min-w-12 are 48), a visible focus ring, an icon.
  expect(button.className).toContain("min-h-12");
  expect(button.className).toContain("min-w-12");
  expect(button.className).toContain("focus-visible:outline-accent");
  expect(button.querySelector("svg")).toBeTruthy();
  fireEvent.click(button);
  expect(scrollSpy).toHaveBeenCalledWith({ top: stainedSkipTop(0, 800, 11), behavior: "smooth" });
  // The end of the layer: 300vh + 550vh of 800 px screens.
  expect(stainedSkipTop(0, 800, 11)).toBe(850 * 8);
  expect(stainedSkipTop(1000, 800, 11)).toBe(1000 + 850 * 8);
  expect(stainedSkipTop(0, 800, 11)).toBe(shelfLayerTimes(11).end * 400 * 8);
  delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
});

test("with reduced motion: one still picture (the last), the quote, the list; nothing else loads, no layer, no button, no GSAP", () => {
  renderLayer({ reducedMotion: true });
  const images = document.querySelectorAll("img");
  expect(images).toHaveLength(1);
  expect(images[0].getAttribute("src")).toBe(stainedFrames[10].src);
  expect(images[0].getAttribute("alt")).toBe("");
  expect(document.querySelector("[data-stained-layer]")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  const still = document.querySelector("[data-stained-still]") as HTMLElement;
  expect(still.textContent).toContain(stainedQuote[0]);
  expect(still.textContent).toContain(stainedQuote[1]);
  expect(document.querySelectorAll("[data-stained-words] li")).toHaveLength(11);
});

test("the picture box covers a wide screen and fits a tall one whole (a phone is never cropped)", () => {
  renderLayer();
  const box = document.querySelector("[data-stained-frame]")!.parentElement as HTMLElement;
  // As wide as the stage, as high as the picture, but never higher than the stage:
  // wider than 16:9 -> the stage's height (cover); narrower -> the picture's height (whole).
  expect(box.style.width).toBe("100cqw");
  expect(box.style.height).toMatch(/^min\(100cqh, /); // the picture's own height is 55.81cqw
});

test("source rules: no gsap.from, no CSS transition on anything GSAP moves, no ref read in GSAP's code", () => {
  const source = readFileSync("components/story/StainedStory.tsx", "utf8");
  expect(source).not.toMatch(/gsap\.from\(|tl\.from\(|fromTo\(/);
  // The only transition is on the <img>, which GSAP never touches (its parents move).
  const lines = source.split("\n").filter((line) => line.includes("transition"));
  expect(lines.filter((line) => !line.includes("transition-opacity duration-base"))).toEqual([]);
  expect(lines).toHaveLength(1);
  expect(source).not.toMatch(/\[[0-9.]+(px|vh|rem)\]|text-\[#/);
});
