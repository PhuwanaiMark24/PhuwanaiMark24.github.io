// Scene 6 ("Let's talk."): render the scene alone with GSAP mocked, and check
// what a Visitor can reach and read, and what the scene asks GSAP to do. The
// real fade, the real focus, Enter/Space on the lamp and the auto-on timer in
// a real window are checked by hand in Edge: see the ticket 11 report.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { existsSync, readFileSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import SceneSix from "@/components/story/SceneSix";
import { chapters } from "@/components/story/chapters";
import { lamp, lampCameraShift, lampPhoto } from "@/components/story/motion";
import { site } from "@/content/site";
import {
  contactQuote,
  lampHint,
  lampLabel,
  storyContact,
} from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  registerPlugin: vi.fn(),
  to: vi.fn(),
  from: vi.fn(),
  set: vi.fn(),
  timeline: vi.fn(),
  create: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    to: gsapMock.to,
    from: gsapMock.from,
    set: gsapMock.set,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: gsapMock.create },
}));

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; loading?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        className={props.className}
        loading={props.loading as "lazy" | "eager" | undefined}
      />
    );
  }),
}));

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? matches : true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

// A fake IntersectionObserver the test can drive: `see(true)` = the scene is
// (more than `inViewShare`) on screen, `see(false)` = it left.
let observers: { callback: IntersectionObserverCallback; options?: IntersectionObserverInit }[] = [];
function see(visible: boolean) {
  act(() =>
    observers.forEach((observer) =>
      observer.callback(
        [{ isIntersecting: visible } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    ),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  observers = [];
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation(() => ({ to: vi.fn().mockReturnThis() }));
  window.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      observers.push({ callback, options });
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
});

// The content draft §5 and §1, typed out here on purpose: the test must fail
// if content/story.ts drifts from what the Owner confirmed.
const draft = {
  title: "Let's talk.",
  text: "I'm looking for a frontend or full-stack internship. Send me a note. I'd love to hear from you.",
  quote: "Don't copy anyone. It always starts with you.",
};

const lampButton = () => screen.getByRole("button", { name: lampLabel });
const letterWrap = () => document.querySelector("[data-letter-wrap]") as HTMLElement;
const heading = () => document.querySelector("h2") as HTMLElement;
const lightLamp = () => fireEvent.click(lampButton());
// The letter can be reached when it starts to appear, `lamp.letter.at` s later.
const letterAppears = () => act(() => vi.advanceTimersByTime(lamp.letter.at * 1000));
const classesOf = (selector: string) =>
  (document.querySelector(selector) as HTMLElement).className;

test("the content is exactly what the Owner confirmed", () => {
  expect(storyContact.title).toBe(draft.title);
  expect(storyContact.text).toBe(draft.text);
  expect(contactQuote).toBe(draft.quote);
  expect(chapters[6].name).toBe(draft.title);
});

test("the lamp is a real button whose name says what it does", () => {
  render(<SceneSix reducedMotion={false} />);

  const button = lampButton();
  expect(button.tagName).toBe("BUTTON");
  expect(button.getAttribute("type")).toBe("button");
  expect(lampLabel).toBe("Turn on the lamp to read the contact letter");
  // The hand-lettered hint is only for the eyes: the button already has a name.
  const hint = screen.getByText(lampHint);
  expect(hint.getAttribute("aria-hidden")).toBe("true");
});

test("before the light is on the letter cannot be reached (inert) and is not seen", () => {
  render(<SceneSix reducedMotion={false} />);

  expect(letterWrap().hasAttribute("inert")).toBe(true);
  expect(document.querySelector("[data-letter]")!.className).toContain("opacity-0");
  // The room starts dark: the black layer is on, the lamp photo is not.
  const dim = document.querySelector("[data-lamp-dim]") as HTMLElement;
  expect(Number(dim.style.opacity)).toBe(lamp.offDim);
  expect(lamp.offDim).toBeGreaterThan(0.8);
  expect(lamp.offDim).toBeLessThan(1);
  expect(dim.className).toContain("bg-void");
});

test("the dark room is the night photo (lamp off), and the lit room is the lamp photo with the alt", () => {
  render(<SceneSix reducedMotion={false} />);

  const night = document.querySelector("img[src='/story/rooms/room-4-night.webp']") as HTMLImageElement;
  const lit = document.querySelector("img[src='/story/rooms/room-5-lamp.webp']") as HTMLImageElement;
  expect(night.getAttribute("alt")).toBe("");
  expect(lit.getAttribute("alt")?.length).toBeGreaterThan(20);
  // The lamp photo is put in the page early (lazy) so it is ready at the click.
  expect(lit.getAttribute("loading")).toBe("lazy");
  expect(screen.getAllByRole("img")).toHaveLength(1);
});

test("clicking the lamp turns the light on: the letter can be reached and the focus goes to the heading", () => {
  render(<SceneSix reducedMotion={false} />);

  lightLamp();
  // Not yet: the letter is still invisible, so it cannot be reached either.
  expect(letterWrap().hasAttribute("inert")).toBe(true);
  act(() => vi.advanceTimersByTime(lamp.letter.at * 1000 - 1));
  expect(letterWrap().hasAttribute("inert")).toBe(true);
  letterAppears();

  expect(letterWrap().hasAttribute("inert")).toBe(false);
  expect(document.activeElement).toBe(heading());
  expect(heading().textContent).toBe(draft.title);
  // One way: the lamp (and its hint) can no longer be reached or clicked.
  expect(document.querySelector("[data-lamp-wrap]")!.hasAttribute("inert")).toBe(true);
});

test("the click asks GSAP for the light, the bloom, one camera push-in on the lamp, then the letter in place (no slide)", () => {
  render(<SceneSix reducedMotion={false} />);
  gsapMock.to.mockClear();
  gsapMock.set.mockClear();

  lightLamp();

  const tweens = gsapMock.to.mock.calls as [unknown, Record<string, unknown>][];
  const tweened = (selector: string) =>
    tweens.filter(([target]) => target === document.querySelector(selector));
  expect(tweened("[data-lamp-dim]")[0][1]).toMatchObject({ opacity: 0 });
  expect(tweened("[data-lamp-photo]")[0][1]).toMatchObject({ opacity: 1 });
  expect(tweened("[data-lamp-bloom]")[0][1]).toMatchObject({ opacity: 1, scale: 1 });
  expect(tweened("[data-letter]")[0][1]).toMatchObject({ opacity: 1, y: 0, scale: 1 });
  expect(tweened("[data-letter]")[0][1]).not.toHaveProperty("x");
  const camera = tweened("[data-lamp-camera]");
  expect(camera).toHaveLength(1);
  expect(camera[0][1]).toMatchObject({ scale: lamp.zoom.scale, delay: lamp.zoom.at, duration: lamp.zoom.duration });
  expect(typeof camera[0][1].x).toBe("number");
  expect(typeof camera[0][1].y).toBe("number");
  // The order the Visitor sees: light, bloom, camera, letter, tag.
  const delays = [
    0,
    tweened("[data-lamp-bloom]")[0][1].delay as number,
    camera[0][1].delay as number,
    tweened("[data-letter]")[0][1].delay as number,
    tweened("[data-resume-tag]")[0][1].delay as number,
  ];
  expect([...delays].sort((a, b) => a - b)).toEqual(delays);
  // The camera grows around a point, set before it moves.
  const camSet = (gsapMock.set.mock.calls as [unknown, Record<string, unknown>][]).find(
    ([target]) => target === document.querySelector("[data-lamp-camera]"),
  );
  expect(String(camSet![1].transformOrigin)).toMatch(/px .*px/);
  expect(tweened("[data-resume-tag]")[0][1]).toMatchObject({ y: 0 });
  // Hidden by an explicit set, shown by `to` with plain numbers: never `from`.
  expect(gsapMock.from).not.toHaveBeenCalled();
  const sets = gsapMock.set.mock.calls as [unknown, Record<string, unknown>][];
  expect(sets.some(([target]) => target === document.querySelector("[data-letter]"))).toBe(true);
  // The letter is not inside the camera, so its text is not scaled and a link
  // is clicked where it is drawn.
  expect(document.querySelector("[data-lamp-camera] [data-letter]")).toBeNull();
  expect(document.querySelector("[data-lamp-camera]")!.contains(document.querySelector("[data-lamp-bloom]"))).toBe(true);
});

test("no CSS transition on anything GSAP moves, except transition-lift (top and shadow only) on the tag", () => {
  render(<SceneSix reducedMotion={false} />);

  for (const selector of [
    "[data-lamp-camera]",
    "[data-lamp-dim]",
    "[data-lamp-photo]",
    "[data-lamp-bloom]",
    "[data-letter-wrap]",
    "[data-letter]",
    "[data-resume-tag]",
    "[data-lamp-wrap]",
    "[data-lamp-ring]",
  ]) {
    expect(classesOf(selector), selector).not.toMatch(/\btransition(?!-lift)/);
  }
});

test("the only gradient is the bloom (exception E4): no gradient class on any UI", () => {
  render(<SceneSix reducedMotion={false} />);

  expect(document.querySelector("[data-lamp-bloom]")!.className).toContain("lamp-bloom");
  const names = Array.from(document.querySelectorAll("*")).flatMap((el) =>
    (el.getAttribute("class") ?? "").split(/\s+/),
  );
  expect(names.filter((name) => /^(bg-gradient|bg-linear|bg-radial|from-|via-|to-)/.test(name))).toEqual([]);
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/@utility lamp-bloom\s*{[^}]*radial-gradient/);
  expect(css).toContain("--color-lamp-glow");
});

test("the letter shows the confirmed words, the epigraph and the links, and nothing else", () => {
  render(<SceneSix reducedMotion={false} />);
  lightLamp();
  letterAppears();

  const letter = document.querySelector("[data-letter]") as HTMLElement;
  expect(heading().textContent).toBe(draft.title);
  expect(screen.getByText(draft.text)).toBeTruthy();
  expect(screen.getByText(draft.quote)).toBeTruthy();
  expect(letter.textContent).toContain("CHAPTER 06");

  const email = screen.getByRole("link", { name: site.email });
  expect(email.getAttribute("href")).toBe(`mailto:${site.email}`);
  expect(site.email).toBe("phuwanaimark.work@gmail.com");

  const github = screen.getByRole("link", { name: "github.com/PhuwanaiMark24" });
  expect(github.getAttribute("href")).toBe("https://github.com/PhuwanaiMark24");
  expect(github.getAttribute("rel")).toContain("noopener");

  const resume = screen.getByRole("link", { name: /resume\.pdf/ });
  expect(resume.getAttribute("href")).toBe("/resume.pdf");
  expect(resume.hasAttribute("download")).toBe(true);
  expect(existsSync("public/resume.pdf")).toBe(true);

  // Content rules: no phone number, no LinkedIn, no back-to-the-door link.
  // (The form in the letter is tested in scene-six-form.test.tsx.)
  expect(letter.textContent).not.toMatch(/linkedin|\+?\d[\d\s-]{8,}|back to the door/i);
  expect(letter.querySelectorAll("form")).toHaveLength(1);
  expect(letter.textContent).not.toContain("[[TODO");
});

test("the letter's focus outlines are readable on paper (ink, not the pale accent)", () => {
  render(<SceneSix reducedMotion={false} />);

  for (const link of document.querySelectorAll("[data-letter] a")) {
    expect(link.className).toContain("focus-visible:outline-ink");
    expect(link.className).not.toContain("outline-accent");
  }
});

test("if nobody clicks, the light turns on by itself after the set time in view", () => {
  render(<SceneSix reducedMotion={false} />);
  expect(lamp.autoOnSeconds).toBe(8);
  expect(observers[0].options?.threshold).toBe(lamp.inViewShare);

  see(true);
  act(() => vi.advanceTimersByTime(lamp.autoOnSeconds * 1000 - 1));
  expect(letterWrap().hasAttribute("inert")).toBe(true);
  act(() => vi.advanceTimersByTime(1));
  letterAppears();

  expect(letterWrap().hasAttribute("inert")).toBe(false);
  // The Visitor did not press anything: the focus is not taken away from them.
  expect(document.activeElement).toBe(document.body);
});

test("leaving the scene before the time is up cancels the timer; coming back starts it again", () => {
  render(<SceneSix reducedMotion={false} />);

  see(true);
  act(() => vi.advanceTimersByTime(5000));
  see(false);
  act(() => vi.advanceTimersByTime(60000));
  expect(letterWrap().hasAttribute("inert")).toBe(true);

  see(true);
  act(() => vi.advanceTimersByTime(lamp.autoOnSeconds * 1000));
  letterAppears();
  expect(letterWrap().hasAttribute("inert")).toBe(false);
});

test("if the Visitor is on the lamp with the keyboard when the timer fires, the focus follows to the heading", () => {
  render(<SceneSix reducedMotion={false} />);
  lampButton().focus();

  see(true);
  act(() => vi.advanceTimersByTime(lamp.autoOnSeconds * 1000));
  letterAppears();

  expect(document.activeElement).toBe(heading());
});

test("a lit room stays lit: scrolling away and back does not switch it off or restart the timer", () => {
  render(<SceneSix reducedMotion={false} />);
  lightLamp();
  letterAppears();
  gsapMock.to.mockClear();

  see(false);
  see(true);
  act(() => vi.advanceTimersByTime(60000));

  expect(letterWrap().hasAttribute("inert")).toBe(false);
  expect(gsapMock.to).not.toHaveBeenCalled();
});

test("leaving the page reverts what scene 6 made, and stops the timer", () => {
  const { unmount } = render(<SceneSix reducedMotion={false} />);
  see(true);
  gsapMock.revert.mockClear();

  unmount();

  expect(gsapMock.revert).toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

test("reduced motion: the room is already lit, the letter is all there, nothing moves", () => {
  setReducedMotion(true);
  render(<SceneSix reducedMotion={true} />);

  expect(screen.queryByRole("button", { name: lampLabel })).toBeNull();
  expect(screen.queryByText(lampHint)).toBeNull();
  expect(document.querySelector("[data-lamp-dim]")).toBeNull();
  expect(letterWrap().hasAttribute("inert")).toBe(false);
  expect(document.querySelector("[data-letter]")!.className).not.toContain("opacity-0");
  expect(screen.getByText(draft.text)).toBeTruthy();
  expect(screen.getByText(draft.quote)).toBeTruthy();
  expect(screen.getByRole("link", { name: site.email })).toBeTruthy();
  // One still photo: the lit room, with its alt. No night photo.
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(document.querySelector("img[src='/story/rooms/room-4-night.webp']")).toBeNull();
  // No tween, no timer, no observer.
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(document.querySelector("[data-lamp-camera]")!.getAttribute("style")).not.toMatch(/scale|transform/);
  expect(observers).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
});

test("the lamp sits on the lamp: its place and size are numbers from motion.ts", () => {
  render(<SceneSix reducedMotion={false} />);

  const wrap = document.querySelector("[data-lamp-wrap]") as HTMLElement;
  expect(wrap.style.left).toBe(`${lamp.center.x}%`);
  expect(wrap.style.top).toBe(`${lamp.center.y}%`);
  expect(lamp.center.x).toBeGreaterThan(50);
  expect(lamp.center.y).toBeGreaterThan(0);
  expect(lamp.center.y).toBeLessThan(100);
  expect(lampButton().className).toContain("w-lamp-target");
});

test("the scene's classes only use spacing numbers that exist in the theme (0, 1, 2, 4, 6, 8, 12, 16, 24)", () => {
  render(<SceneSix reducedMotion={false} />);

  const allowed = new Set(["0", "1", "2", "4", "6", "8", "12", "16", "24"]);
  const classes = Array.from(document.querySelectorAll("*"))
    .flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/))
    .filter(Boolean);
  for (const name of classes) {
    const match = name.match(/(?:^|:)-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|top|bottom|left|right|inset)-(\d+)$/);
    if (match) expect(allowed.has(match[1]), name).toBe(true);
    expect(name, name).not.toMatch(/\[.+\]/);
  }
});

// Contrast on the paper (computed from the tokens in globals.css): ink is 14.3
// to 1, the small label at ink/80 is 7.7 to 1 (ink/60 would be 4.1, too low),
// ink on the yellow tag is 12.6 to 1. Small text needs 4.5.
test("small text on the letter is dark enough (the label is ink/80, never ink/60)", () => {
  render(<SceneSix reducedMotion={false} />);

  const label = screen.getByText(/CHAPTER 06/);
  expect(label.className).toContain("text-ink/80");
  expect(document.querySelector("[data-letter]")!.innerHTML).not.toContain("text-ink/60");
});

// The camera push-in must never show the edge of the photo. Window shapes are
// real ones; the photo's box is as CSS makes it (at least as big as the scene,
// in the photo's shape, aligned by lamp.panX), the lamp is at lamp.center.
const windows = [
  [1280, 650],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
  [390, 667],
  [390, 844],
] as const;

test("the camera push-in keeps the lamp near the middle and never shows the edge of the photo", () => {
  for (const [width, height] of windows) {
    const boxWidth = Math.max(width, (height * lampPhoto.width) / lampPhoto.height);
    const boxHeight = (boxWidth * lampPhoto.height) / lampPhoto.width;
    const box = {
      left: (width * lamp.panX) / 100 - (boxWidth * lamp.panX) / 100,
      top: height / 2 - boxHeight / 2,
      width: boxWidth,
      height: boxHeight,
    };
    const spot = { x: box.left + (boxWidth * lamp.center.x) / 100, y: box.top + (boxHeight * lamp.center.y) / 100 };
    const shift = lampCameraShift({ stage: { width, height }, box, lamp: spot, scale: lamp.zoom.scale });
    // Where the photo's edges land after growing around the lamp, then moving.
    const edge = (at: number, from: number) => at + (from - at) * lamp.zoom.scale;
    const label = `${width}x${height}`;
    expect(edge(spot.x, box.left) + shift.x, label).toBeLessThanOrEqual(0.001);
    expect(edge(spot.x, box.left + box.width) + shift.x, label).toBeGreaterThanOrEqual(width - 0.001);
    expect(edge(spot.y, box.top) + shift.y, label).toBeLessThanOrEqual(0.001);
    expect(edge(spot.y, box.top + box.height) + shift.y, label).toBeGreaterThanOrEqual(height - 0.001);
    // The lamp ends up within a third of the scene from its middle.
    expect(Math.abs(spot.x + shift.x - width / 2), label).toBeLessThanOrEqual(width / 3);
    expect(Math.abs(spot.y + shift.y - height / 2), label).toBeLessThanOrEqual(height / 3);
  }
});

test("lampCameraShift puts the lamp exactly in the middle when there is room, and never gives NaN", () => {
  const roomy = lampCameraShift({
    stage: { width: 1000, height: 600 },
    box: { left: -500, top: -300, width: 2000, height: 1200 },
    lamp: { x: 700, y: 250 },
    scale: 1.6,
  });
  expect(700 + roomy.x).toBeCloseTo(500);
  expect(250 + roomy.y).toBeCloseTo(300);
  const empty = lampCameraShift({
    stage: { width: 0, height: 0 },
    box: { left: 0, top: 0, width: 0, height: 0 },
    lamp: { x: 0, y: 0 },
    scale: 1.6,
  });
  expect(Number.isFinite(empty.x) && Number.isFinite(empty.y)).toBe(true);
});

test("the zoom numbers are sane: a push-in, the letter after the camera starts, the tag after the letter", () => {
  expect(lamp.zoom.scale).toBeGreaterThan(1);
  expect(lamp.zoom.scale).toBeLessThanOrEqual(2);
  expect(lamp.zoom.at).toBeGreaterThanOrEqual(lamp.bloom.at);
  expect(lamp.letter.at).toBeGreaterThan(lamp.zoom.at);
  expect(lamp.letter.at).toBeLessThan(lamp.zoom.at + lamp.zoom.duration);
  expect(lamp.letter.from).toBeLessThan(1);
});

// The layout: the room is one screen and sticks to the top; the letter flows
// over it in the same grid cell. Cut to one screen until it appears, then as
// tall as it is. Nothing above the sticky room may clip (overflow), or it stops
// sticking; the room itself clips the grown picture.
test("the room sticks and the letter flows: sticky one-screen room, letter in the same cell, no overflow above the room", () => {
  render(<SceneSix reducedMotion={false} />);

  const stage = document.querySelector("[data-lamp-stage]") as HTMLElement;
  const room = document.querySelector("[data-lamp-room]") as HTMLElement;
  expect(stage.className).toContain("grid");
  expect(stage.className).not.toMatch(/overflow/);
  for (let el = stage.parentElement; el; el = el.parentElement) {
    expect(el.className ?? "", el.tagName).not.toMatch(/overflow-(hidden|auto|scroll|clip)/);
  }
  expect(room.className).toMatch(/(^| )sticky( |$)/);
  expect(room.className).toContain("top-0");
  expect(room.className).toContain("h-screen");
  expect(room.className).toContain("overflow-hidden");
  expect(room.contains(document.querySelector("[data-lamp-camera]"))).toBe(true);
  expect(room.contains(letterWrap())).toBe(false);
  expect(room.className).toContain("col-start-1");
  expect(letterWrap().className).toContain("col-start-1");
  expect(letterWrap().className).toContain("row-start-1");
});

test("the dark scene is one screen tall; the letter's box grows to its own height when it can be reached", () => {
  render(<SceneSix reducedMotion={false} />);
  expect(letterWrap().className).toContain("h-screen");
  expect(letterWrap().className).toContain("overflow-hidden");
  expect(letterWrap().className).not.toContain("min-h-screen");

  lightLamp();
  letterAppears();
  expect(letterWrap().className).toContain("min-h-screen");
  expect(letterWrap().className).not.toMatch(/(^| )h-screen( |$)/);
  expect(letterWrap().className).not.toContain("overflow-hidden");
});

test("reduced motion: the letter's box has its own height from the start", () => {
  render(<SceneSix reducedMotion={true} />);
  expect(letterWrap().className).toContain("min-h-screen");
  expect(letterWrap().className).not.toContain("overflow-hidden");
});
