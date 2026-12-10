// Scene 3 ("What I'm into"): render the scene alone with GSAP mocked and check
// what a Visitor reads, what the scene asks GSAP to do, and the camera maths.
// Real scrolling, the sticky stage and the pictures are checked in a browser.
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { fireEvent, render, screen, within } from "@testing-library/react";
import SceneThree from "@/components/story/SceneThree";
import {
  blurSteps,
  eyesBlurPx,
  shelf,
  shelfBox,
  shelfCameraFor,
  shelfFramesPan,
  shelfLayerTimes,
  shelfStops,
  shelfTrackVh,
} from "@/components/story/motion";
import {
  frameButtonLabel,
  intoCards,
  stainedFrames,
  shelfFrames,
  shelfFramesHint,
  shelfImageAlt,
  shelfLogo,
  shelfQuote,
} from "@/content/story";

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
// The game story layer has its own tests (stained-story.test.tsx). Here it is a
// stub with one button, so the test can tell the scene "the layer covers the shelf".
vi.mock("@/components/story/StainedStory", () => ({
  default: ({ onCoveringChange }: { onCoveringChange?: (covering: boolean) => void }) => (
    <button type="button" data-stub-cover onClick={() => onCoveringChange?.(true)}>
      stub
    </button>
  ),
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
  expect(shelfQuote).toBe("The only hope in code never stop thinking new.");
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
  const layer = shelfLayerTimes(stainedFrames.length);
  const camera = steps.filter((step) => step.kind === "fromTo");
  expect(camera.map((step) => step.at)).toEqual([
    shelf.toBooks.at,
    shelf.toController.at,
    layer.backout,
    layer.pan,
  ]);
  // In order: whip, books, controller; the cards after the camera gets there.
  expect(shelf.whip.at + shelf.whip.duration).toBeLessThanOrEqual(shelf.toBooks.at);
  expect(shelf.toBooks.at + shelf.toBooks.duration).toBeLessThanOrEqual(shelf.reading.at);
  expect(shelf.reading.out).toBeLessThanOrEqual(shelf.toController.at);
  expect(shelf.toController.at + shelf.toController.duration).toBeLessThanOrEqual(shelf.playing.at);
  expect(shelf.playing.at + shelf.playing.duration).toBeLessThanOrEqual(shelf.toOverview.at);
  // The game story layer starts where the PLAYING stop ends. The way back to the
  // whole shelf happens under it (after it is whole, before it fades out); the
  // frames and the pan come after it, and the timeline ends with the pan.
  expect(layer.start).toBe(shelf.toOverview.at);
  expect(layer.backout).toBeGreaterThan(layer.start);
  expect(layer.backout + shelf.toOverview.duration).toBeLessThan(layer.end);
  expect(layer.frames + shelf.frames.duration).toBeLessThanOrEqual(layer.total);
  expect(layer.pan + shelf.frames.pan.duration).toBeCloseTo(layer.total, 10);
  // An empty step at the end makes the timeline exactly as long as the scroll.
  expect(steps.find((step) => step.kind === "to" && step.at === layer.total)).toBeDefined();
  // Every later camera move starts from where the one before ended (no jump back).
  for (const move of camera.slice(1)) expect(move.vars.immediateRender).toBe(false);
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

test("the track is as tall as the scroll (the old 400vh plus the game story layer) and the old scroll distances up to PLAYING are kept (old share times 0.75)", () => {
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(new RegExp(String.raw`--spacing-shelf-scroll:\s*${shelfTrackVh(stainedFrames.length)}vh`));
  // The layer (550vh) goes in at the end of PLAYING; the frames' pan (56vh) is kept.
  expect(shelfTrackVh(stainedFrames.length)).toBe(1006);
  // 400vh track -> 300vh scroll; 500vh track -> 400vh scroll.
  expect(shelf.toBooks.at).toBeCloseTo(0.22 * 0.75, 10);
  expect(shelf.toController.at).toBeCloseTo(0.58 * 0.75, 10);
  expect(shelf.playing.at).toBeCloseTo(0.76 * 0.75, 10);
});

test("three frame buttons, each named for what it opens, placed on the frame by % of the photo", () => {
  render(<SceneThree reducedMotion={false} />);

  const box = document.querySelector("[data-shelf-box]") as HTMLElement;
  const buttons = box.querySelectorAll<HTMLButtonElement>("button[data-frame-button]");
  expect(buttons).toHaveLength(3);
  shelfFrames.forEach((frame, index) => {
    const button = buttons[index];
    expect(button.getAttribute("aria-label")).toBe(frameButtonLabel(frame));
    expect(button.getAttribute("aria-label")).toBe(`Open photos ${frame.title}`);
    expect(button.style.left).toBe(`${frame.spot.left}%`);
    expect(button.style.top).toBe(`${frame.spot.top}%`);
    expect(button.style.width).toBe(`${frame.spot.width}%`);
    expect(button.style.height).toBe(`${frame.spot.height}%`);
    // At least 44 CSS px to press (min-w-12 / min-h-12 = 48px theme spacing).
    expect(button.className).toContain("min-h-12");
    expect(button.className).toContain("min-w-12");
    expect(button.className).toContain("focus-visible:outline-accent");
    // A small icon on the corner and a ring, both hidden from a screen reader.
    expect(button.querySelector("svg")).toBeTruthy();
    expect(button.querySelector("[data-frame-ring]")?.getAttribute("aria-hidden")).toBe("true");
  });
  // The spec's three places.
  expect(shelfFrames.map((frame) => frame.spot)).toEqual([
    { left: 10.47, top: 11.9, width: 9.06, height: 19.25 },
    { left: 43.44, top: 11.9, width: 9.69, height: 19.25 },
    { left: 73.63, top: 11.55, width: 11.91, height: 19.03 },
  ]);
});

test("with motion the frame buttons and the hint start hidden with autoAlpha, so Tab and clicks cannot reach them", () => {
  render(<SceneThree reducedMotion={false} />);

  const layer = document.querySelector("[data-frames]");
  const hint = document.querySelector("[data-frames-hint]");
  const hidden = gsapMock.set.mock.calls.find(
    (call) => Array.isArray(call[0]) && call[0].includes(layer) && call[0].includes(hint),
  );
  expect(hidden?.[1]).toEqual({ autoAlpha: 0 });
  const show = steps.find((step) => Array.isArray(step.target) && step.target.includes(layer))!;
  expect(show.vars.autoAlpha).toBe(1);
  expect(show.at).toBe(shelfLayerTimes(stainedFrames.length).frames);
  // The layer lets clicks through; only the buttons catch them.
  expect(layer?.className).toContain("pointer-events-none");
  // The chapter card goes with autoAlpha too, or it would catch clicks meant for frame 1.
  const chapter = steps.find((step) => step.target === document.querySelector("[data-chapter-card]"))!;
  expect(chapter.vars.autoAlpha).toBe(0);
  // The hint says what to do, and a screen reader skips it (the buttons have names).
  expect(hint?.textContent).toBe(shelfFramesHint);
  expect(shelfFramesHint).toBe("Tap a frame");
  expect(hint?.getAttribute("aria-hidden")).toBe("true");
});

test("the ring and the PLAYING card go before the frames (the card would cover frame 1)", () => {
  render(<SceneThree reducedMotion={false} />);

  const out = steps.find(
    (step) => Array.isArray(step.target) && step.target.includes(document.querySelector("[data-playing-card]")),
  )!;
  expect(out.vars.autoAlpha).toBe(0);
  // It goes under the game story layer, once that is whole.
  expect(out.at).toBe(shelfLayerTimes(stainedFrames.length).backout);
});

test("the frame rings breathe with their own repeating tween, and only with motion", () => {
  render(<SceneThree reducedMotion={false} />);
  const pulses = gsapMock.to.mock.calls.filter((call) => call[1]?.repeat === -1);
  expect(pulses).toHaveLength(2);
  expect(pulses[1][0]).toHaveLength(3);
  expect(pulses[1][1].duration).toBe(shelf.frameRing.seconds);
});

test("with reduced motion the frame buttons are all there, not hidden, and the rings are still", () => {
  render(<SceneThree reducedMotion={true} />);

  const buttons = document.querySelectorAll<HTMLButtonElement>("button[data-frame-button]");
  expect(buttons).toHaveLength(3);
  expect(screen.getAllByRole("button", { name: /^Open photos / })).toHaveLength(3);
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  // Nothing hides the hint or the layer.
  expect((document.querySelector("[data-frames]") as HTMLElement).style.visibility).toBe("");
  expect((document.querySelector("[data-frames-hint]") as HTMLElement).style.visibility).toBe("");
  buttons.forEach((button) => {
    expect(button.querySelector("[data-frame-ring]")?.className).toContain("opacity-70");
  });
});

test("the READING card is a button that opens the book; the PLAYING card is not a button", () => {
  render(<SceneThree reducedMotion={false} />);

  const reading = document.querySelector("[data-reading-card]") as HTMLElement;
  const button = reading.querySelector("button");
  expect(button).toBeTruthy();
  expect(button?.textContent).toContain(intoCards[1].label);
  expect(button?.textContent).toContain(intoCards[1].text);
  expect(button?.querySelector("svg")).toBeTruthy(); // BookOpen: says it can be pressed
  expect((document.querySelector("[data-playing-card]") as HTMLElement).querySelector("button")).toBeNull();
  // The READING card is hidden with autoAlpha until the camera is on the books.
  expect(gsapMock.set.mock.calls.some((call) => Array.isArray(call[0]) && call[0].includes(reading) && call[1]?.autoAlpha === 0)).toBe(true);
});

test("pressing a frame opens its gallery; pressing the READING card opens the book", () => {
  render(<SceneThree reducedMotion={true} />);

  const [school, , build] = screen.getAllByRole("button", { name: /^Open photos / });
  fireEvent.click(build);
  expect(screen.getByText(shelfFrames[2].title).tagName).toBe("H2");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByText(shelfFrames[2].title)).toBeNull();
  fireEvent.click(school);
  expect(screen.getByText(shelfFrames[0].title).tagName).toBe("H2");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));

  fireEvent.click(screen.getByRole("button", { name: /The Mountain Is You/ }));
  expect(screen.getByText("The Mountain Is You", { selector: "h2" })).toBeTruthy();
});

test("the camera along the row of frames: a phone pans, a wide screen does not, no edge ever shows, zoom 1", () => {
  const spots = shelfFrames.map((frame) => frame.spot);
  for (const stage of [
    { width: 1920, height: 1080 },
    { width: 1280, height: 650 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 390, height: 667 },
  ]) {
    const box = shelfBox(stage, shelf.focusX);
    const row = shelfFramesPan(stage, spots);
    for (const stop of [row.from, row.to]) {
      expect(stop.scale).toBe(1);
      expect(box.left + stop.x).toBeLessThanOrEqual(0.5);
      expect(box.left + box.width + stop.x).toBeGreaterThanOrEqual(stage.width - 0.5);
      expect(stop.y).toBe(0);
    }
    if (stage.width >= 1280 && box.width - stage.width < 1) {
      expect(row.from.x).toBeCloseTo(row.to.x, 5);
    }
  }
  const phone = shelfFramesPan({ width: 390, height: 844 }, spots);
  expect(phone.to.x).toBeLessThan(phone.from.x - 300);
  // On a phone the first frame is in view at the start and the last at the end.
  const box = shelfBox({ width: 390, height: 844 }, shelf.focusX);
  const centre = (spot: { left: number; width: number }) => box.left + ((spot.left + spot.width / 2) / 100) * box.width;
  expect(Math.abs(centre(spots[0]) + phone.from.x - 195)).toBeLessThan(1);
  expect(Math.abs(centre(spots[2]) + phone.to.x - 195)).toBeLessThan(1);
});

test("the CEDT logo is on the frame in the middle: not a button, in the photo's layer, same with reduced motion", () => {
  for (const reduced of [false, true]) {
    const view = render(<SceneThree reducedMotion={reduced} />);
    const plate = document.querySelector("[data-shelf-logo]") as HTMLElement;
    expect(plate.parentElement).toBe(document.querySelector("[data-shelf-box]"));
    expect(plate.style.left).toBe(`${shelfLogo.spot.left}%`);
    expect(plate.style.top).toBe(`${shelfLogo.spot.top}%`);
    expect(plate.style.width).toBe(`${shelfLogo.spot.width}%`);
    expect(plate.style.height).toBe(`${shelfLogo.spot.height}%`);
    // No dark plate: a white backing that is the same white as the picture.
    expect(plate.className).toContain("bg-on-accent");
    expect(plate.className).not.toContain("bg-void");
    const image = within(plate).getByAltText(shelfLogo.alt);
    expect(image.getAttribute("src")).toBe("/story/frames/frame-cedt.webp");
    expect(image.className).toContain("object-contain");
    expect(plate.closest("button")).toBeNull();
    view.unmount();
  }
  expect(shelfLogo.spot).toEqual({ left: 37.81, top: 43.39, width: 9.92, height: 18.54 });
});

test("while the game story layer covers the shelf the shelf is inert, and it is free again after", () => {
  render(<SceneThree reducedMotion={false} />);
  const parts = [
    document.querySelector("[data-shelf-camera]")!.parentElement as HTMLElement,
    document.querySelector("[data-reading-card]") as HTMLElement,
    document.querySelector("[data-chapter-card]") as HTMLElement,
  ];
  for (const part of parts) expect(part.hasAttribute("inert")).toBe(false);
  fireEvent.click(document.querySelector("[data-stub-cover]") as HTMLElement);
  for (const part of parts) expect(part.hasAttribute("inert")).toBe(true);
});

test("with reduced motion the game story is one still part after the cards, and no layer is on the stage", () => {
  render(<SceneThree reducedMotion={true} />);
  expect(document.querySelector("[data-stub-cover]")).toBeTruthy();
  expect((document.querySelector("[data-shelf-stage]") as HTMLElement).querySelector("[data-stub-cover]")).toBeNull();
});
