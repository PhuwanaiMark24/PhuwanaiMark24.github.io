// Scene 3 ("What I'm into"): render the scene alone with GSAP mocked and check
// what a Visitor reads, what the scene asks GSAP to do, and the camera maths.
// Real scrolling, the sticky stage and the pictures are checked in a browser.
import { beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import SceneThree from "@/components/story/SceneThree";
import {
  blurSteps,
  eyesBlurPx,
  shelf,
  shelfBox,
  shelfCameraFor,
  shelfStops,
} from "@/components/story/motion";
import { intoCards, shelfImageAlt, shelfQuote } from "@/content/story";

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

function setWide(wide: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: wide,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
}

type Step = { kind: "to" | "fromTo"; target: unknown; vars: Record<string, unknown>; at: number };
let steps: Step[] = [];
let settings: { scrollTrigger: Record<string, unknown> } | null = null;

beforeEach(() => {
  steps = [];
  settings = null;
  setWide(true);
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((config: { scrollTrigger: Record<string, unknown> }) => {
    settings = config;
    const recorder = {
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "to", target, vars, at });
        return recorder;
      },
      fromTo: (target: unknown, _from: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "fromTo", target, vars, at });
        return recorder;
      },
    };
    return recorder;
  });
});

// What the Owner supplied, typed out on purpose: the test must fail if
// content/story.ts drifts from it (docs/v2/v2-decisions-2026-12-08.md, round 2).
test("the words are exactly the Owner's confirmed text", () => {
  expect(shelfQuote).toBe("The only hope in code: never stop thinking new.");
  expect(intoCards).toEqual([
    { label: "PLAYING", text: "Palworld. Where I go to build something different." },
    { label: "READING", text: "The Mountain Is You" },
  ]);
});

test("the chapter card, both cards and the photo's alt text are in the page", () => {
  render(<SceneThree reducedMotion={false} />);

  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("What I'm into");
  expect(screen.getByText(shelfQuote)).toBeTruthy();
  for (const card of intoCards) {
    expect(screen.getByText(card.label)).toBeTruthy();
    expect(screen.getByText(card.text)).toBeTruthy();
  }
  const alt = screen.getByAltText(shelfImageAlt);
  expect(alt.getAttribute("src")).toBe("/story/rooms/room-shelf.webp");
  expect(alt.getAttribute("loading")).toBe("lazy");
});

test("no game character, logo or brand in the words or the alt text, and no author", () => {
  const text = `${shelfImageAlt} ${intoCards.map((card) => card.text).join(" ")}`;
  expect(shelfImageAlt).toMatch(/white game controller/);
  expect(text).not.toMatch(/xbox|playstation|nintendo|sony|microsoft|logo/i);
  expect(text).not.toContain("[[TODO");
  // The book is named by its title only.
  expect(intoCards[1].text).toBe("The Mountain Is You");
});

test("the ring is plain: a border on the controller, hidden from a screen reader", () => {
  render(<SceneThree reducedMotion={false} />);

  const ring = document.querySelector("[data-shelf-box] [aria-hidden='true'].aspect-square") as HTMLElement;
  expect(ring).toBeTruthy();
  expect(ring.style.left).toBe(`${shelf.targets.controller.x}%`);
  expect(ring.style.top).toBe(`${shelf.targets.controller.y}%`);
  expect(ring.querySelector("img, svg")).toBeNull();
  expect(ring.textContent).toBe("");
});

test("with motion: one scrubbed timeline, whip-pan first, then books, then controller", () => {
  render(<SceneThree reducedMotion={false} />);

  expect(settings?.scrollTrigger.scrub).toBe(shelf.scrub);
  expect(settings?.scrollTrigger.invalidateOnRefresh).toBe(true);
  const whip = steps.find((step) => step.vars.xPercent === 0)!;
  expect(whip.at).toBe(shelf.whip.at);
  expect(whip.vars.duration).toBe(shelf.whip.duration);
  // The photo starts off to the left, set by `set` (not by CSS).
  expect(gsapMock.set.mock.calls.some((call) => call[1]?.xPercent === -100)).toBe(true);
  const camera = steps.filter((step) => step.kind === "fromTo");
  expect(camera.map((step) => step.at)).toEqual([shelf.toBooks.at, shelf.toController.at]);
  // In order: whip, books, controller; the cards after the camera gets there.
  expect(shelf.whip.at + shelf.whip.duration).toBeLessThanOrEqual(shelf.toBooks.at);
  expect(shelf.toBooks.at + shelf.toBooks.duration).toBeLessThanOrEqual(shelf.reading.at);
  expect(shelf.reading.out).toBeLessThanOrEqual(shelf.toController.at);
  expect(shelf.toController.at + shelf.toController.duration).toBeLessThanOrEqual(shelf.playing.at);
  expect(shelf.playing.at + shelf.playing.duration).toBeLessThanOrEqual(1);
  // The second camera move starts from where the first ended (no jump back).
  expect(camera[1].vars.immediateRender).toBe(false);
});

test("a wide screen blurs the whip-pan in jumps; a narrow one has no blur", () => {
  render(<SceneThree reducedMotion={false} />);
  expect(gsapMock.set.mock.calls.some((call) => call[1]?.filter === `blur(${eyesBlurPx.wide}px)`)).toBe(true);
  const blur = steps.find((step) => step.vars.filter === "blur(0px)")!;
  expect(blur.vars.ease).toBe(`steps(${blurSteps.wide})`);
  expect(blur.at).toBe(shelf.whip.at);

  steps = [];
  gsapMock.set.mockClear();
  setWide(false);
  render(<SceneThree reducedMotion={false} />);
  expect(gsapMock.set.mock.calls.some((call) => call[1]?.filter !== undefined)).toBe(false);
  expect(steps.some((step) => step.vars.filter !== undefined)).toBe(false);
});

test("the ring breathes with one repeating tween, and only with motion", () => {
  render(<SceneThree reducedMotion={false} />);
  const pulse = gsapMock.to.mock.calls.find((call) => call[1]?.repeat === -1);
  expect(pulse?.[1].yoyo).toBe(true);
  expect(pulse?.[1].duration).toBe(shelf.ring.seconds);
});

test("with reduced motion: nothing is created and the cards are under the photo", () => {
  render(<SceneThree reducedMotion={true} />);

  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(document.querySelector("[data-shelf-track]")?.className).not.toContain("shelf-scroll");
  const stage = document.querySelector("[data-shelf-stage]") as HTMLElement;
  expect(stage.querySelector("[data-reading-card]")).toBeNull();
  expect(document.querySelector("[data-reading-card]")).toBeTruthy();
  expect(document.querySelector("[data-playing-card]")).toBeTruthy();
});

test("no transition on anything GSAP controls", () => {
  const source = readFileSync("components/story/SceneThree.tsx", "utf8");
  expect(source).not.toMatch(/transition/);
});

test("the camera never shows an edge of the photo and grows at most 1.5, on every screen", () => {
  const screens = [
    { width: 1920, height: 1080 },
    { width: 1280, height: 650 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 390, height: 667 },
  ];
  expect(shelf.zoomMax).toBeLessThanOrEqual(1.5);
  for (const stage of screens) {
    const box = shelfBox(stage, shelf.focusX);
    const stops = shelfStops(stage);
    for (const stop of [stops.wide, stops.books, stops.controller]) {
      expect(stop.scale).toBeLessThanOrEqual(1.5);
      // Origin is the top left corner: a box edge lands at move + scale * edge.
      const left = stop.x + stop.scale * box.left;
      const right = stop.x + stop.scale * (box.left + box.width);
      const top = stop.y + stop.scale * box.top;
      const bottom = stop.y + stop.scale * (box.top + box.height);
      expect(left).toBeLessThanOrEqual(0.5);
      expect(right).toBeGreaterThanOrEqual(stage.width - 0.5);
      expect(top).toBeLessThanOrEqual(0.5);
      expect(bottom).toBeGreaterThanOrEqual(stage.height - 0.5);
    }
  }
});

test("each stop puts its place in the middle where the photo's edges allow", () => {
  // A big wide screen: the controller can be centred.
  const stage = { width: 1920, height: 1080 };
  const box = shelfBox(stage, shelf.focusX);
  const stop = shelfCameraFor(shelf.targets.books, stage, shelf.zoomMax);
  const x = stop.x + stop.scale * (box.left + (shelf.targets.books.x / 100) * box.width);
  expect(Math.abs(x - stage.width / 2)).toBeLessThan(1);
});
