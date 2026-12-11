// Seam C: render the story shell with GSAP mocked and check what a Visitor
// sees and what the shell asks GSAP to do. No real scrolling or animation.
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref, type SyntheticEvent } from "react";
import { readFileSync, statSync } from "node:fs";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import StoryShell from "@/components/story/StoryShell";
import { site } from "@/content/site";
import {
  blurSteps,
  buttonPulse,
  captionDelay,
  door,
  doorAway,
  doorPhoto,
  deskCamera,
  deskCameraEase,
  deskEntrance,
  deskLayout,
  deskPhoto,
  deskPolaroids,
  deskScaleAt,
  deskScreen,
  deskScreenAspect,
  deskScreenFadeEase,
  deskScreenFinalWidth,
  deskScreenStart,
  deskZoom,
  polaroidsStartOffset,
  doorJambs,
  doorRightJamb,
  doorSeamOverlap,
  lightAt,
  swingAt,
  eyes,
  eyesBlurPx,
  lidTravelFull,
  wakeStart,
} from "@/components/story/motion";
import { chapters } from "@/components/story/chapters";
import {
  loaderImageAlt,
  chapterLabel,
  comeCloserHint,
  deskImageAlt,
  doorCaption,
  doorImageAlt,
  lampLabel,
  loaderQuote,
  openDoorLabel,
  intoCards,
  shelfQuote,
  storyProjects,
} from "@/content/story";

// vi.hoisted makes these fakes available inside vi.mock, which runs first.
const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  create: vi.fn(),
  refresh: vi.fn(),
  registerPlugin: vi.fn(),
  to: vi.fn(),
  from: vi.fn(),
  set: vi.fn(),
  timeline: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    // Run the callback like the real one, and hand back a revert function.
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert, add: (fn: () => void) => fn() };
    },
    killTweensOf: vi.fn(),
    to: gsapMock.to,
    from: gsapMock.from,
    set: gsapMock.set,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: gsapMock.create, refresh: gsapMock.refresh },
}));

// next/image needs a Next.js server. Here it is a plain <img>.
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: {
      src: string;
      alt: string;
      className?: string;
      onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
      onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
    },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        className={props.className}
        onLoad={props.onLoad}
        onError={props.onError}
      />
    );
  }),
}));

// jsdom never loads images. These stand in for what the browser would say about
// the room image when React first looks at it.
let image = { complete: false, naturalWidth: 0 };
beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, "complete", {
    configurable: true,
    get: () => image.complete,
  });
  Object.defineProperty(HTMLImageElement.prototype, "naturalWidth", {
    configurable: true,
    get: () => image.naturalWidth,
  });
});

// The room image has loaded, then the Visitor presses "Open the door".
function openTheDoor() {
  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  fireEvent.click(screen.getByRole("button", { name: openDoorLabel }));
}

// The wake-up timeline is faked: it records every tween that is added to it
// (target, values and start time). `finishWakeUp(true)` makes it end at once,
// `false` keeps it running.
const wakeSteps: { target: unknown; vars: Record<string, unknown>; at: number }[] = [];
function finishWakeUp(finishes: boolean) {
  gsapMock.timeline.mockImplementation((config?: { onComplete?: () => void }) => {
    const wake = {
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        wakeSteps.push({ target, vars, at });
        return wake;
      },
      // Scene 4's camera uses fromTo; it is not what these tests look at.
      fromTo: () => wake,
    };
    if (finishes) config?.onComplete?.();
    return wake;
  });
}

// jsdom has no matchMedia, so each test sets what the Visitor "prefers".
// `wide` says whether the screen is at least as wide as the md breakpoint.
function setReducedMotion(matches: boolean, wide = true) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? matches : wide,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  image = { complete: false, naturalWidth: 0 };
  document.documentElement.style.overflow = "";
  history.scrollRestoration = "auto";
  window.scrollTo = vi.fn();
  // Like real GSAP, a finished tween calls its onComplete.
  gsapMock.to.mockImplementation(
    (_target: unknown, vars?: { onComplete?: () => void }) => {
      vars?.onComplete?.();
    },
  );
  gsapMock.revert.mockClear();
  gsapMock.create.mockClear();
  gsapMock.refresh.mockClear();
  gsapMock.to.mockClear();
  gsapMock.from.mockClear();
  gsapMock.set.mockClear();
  wakeSteps.length = 0;
  finishWakeUp(true);
  setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
});

test("the story has one scene per chapter, in order, named by chapter", () => {
  render(<StoryShell />);

  const scenes = screen.getAllByRole("region");
  expect(scenes.map((scene) => scene.getAttribute("aria-label"))).toEqual(
    chapters.map((chapter) => chapter.name),
  );
  expect(scenes.map((scene) => scene.id)).toEqual(
    chapters.map((chapter) => chapter.id),
  );
});

test("chapter 03 is the shelf scene: name, epigraph and the two cards", () => {
  render(<StoryShell />);

  const scene = document.getElementById("scene-3") as HTMLElement;
  expect(within(scene).getByRole("heading", { level: 2 }).textContent).toBe("What I'm into");
  expect(within(scene).getByText(shelfQuote)).toBeTruthy();
  for (const card of intoCards) {
    expect(within(scene).getByText(card.label)).toBeTruthy();
    expect(within(scene).getByText(card.text)).toBeTruthy();
  }
  expect(within(scene).queryByText(/coming soon/i)).toBeNull();
});

test("the scenes hold no placeholder and no text from the Owner's TODO list", () => {
  render(<StoryShell />);

  const text = document.body.textContent ?? "";
  expect(text).not.toContain("[[TODO");
});

test("a skip the tour link leads to /details", () => {
  render(<StoryShell />);

  const link = screen.getByRole("link", { name: /skip the tour/i });
  expect(link.getAttribute("href")).toBe("/details");
});

test("no sound button is shown in round 1", () => {
  render(<StoryShell />);

  expect(screen.queryByRole("button", { name: /sound/i })).toBeNull();
});

test("with normal motion, the shell knows motion is allowed and watches every scene", () => {
  render(<StoryShell />);

  expect(
    document.querySelector("[data-reduced-motion]")?.getAttribute("data-reduced-motion"),
  ).toBe("false");
  // One trigger per scene (current chapter) and one for the progress line.
  expect(gsapMock.create).toHaveBeenCalledTimes(chapters.length + 1);
});

test("with reduced motion, the shell says so and starts no animation", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(
    document.querySelector("[data-reduced-motion]")?.getAttribute("data-reduced-motion"),
  ).toBe("true");
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  // Every scene's content is still on the page.
  expect(screen.getAllByRole("region")).toHaveLength(chapters.length);
});

// Pretend the Visitor scrolled so that scene `index` is on screen: call the
// onToggle that the shell gave to ScrollTrigger for that scene.
function scrollToScene(index: number) {
  const config = gsapMock.create.mock.calls
    .map((call) => call[0])
    .filter((c) => c.onToggle)[index];
  act(() => config.onToggle({ isActive: true }));
}

test("the chapter nav has seven tabs named by chapter, and marks the current one", () => {
  render(<StoryShell />);
  openTheDoor();

  const nav = screen.getByRole("navigation", { name: "Chapters" });
  const tabs = within(nav).getAllByRole("button");
  expect(tabs.map((tab) => tab.getAttribute("aria-label"))).toEqual(
    chapters.map((chapter) => `${chapter.number} ${chapter.name}`),
  );
  expect(tabs.map((tab) => tab.textContent)).toEqual(
    chapters.map((chapter) => chapter.number),
  );

  // First tab is current at the start; exactly one tab is current.
  expect(tabs[0].getAttribute("aria-current")).toBe("step");
  expect(tabs.filter((tab) => tab.hasAttribute("aria-current"))).toHaveLength(1);

  scrollToScene(5);
  expect(tabs[5].getAttribute("aria-current")).toBe("step");
  expect(tabs[0].hasAttribute("aria-current")).toBe(false);
});

test("clicking a tab scrolls its scene into view, gliding when motion is allowed", () => {
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  render(<StoryShell />);
  openTheDoor();

  fireEvent.click(screen.getByRole("button", { name: "03 What I'm into" }));

  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
});

test("with reduced motion, clicking a tab jumps at once instead of gliding", () => {
  setReducedMotion(true);
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  render(<StoryShell />);

  fireEvent.click(screen.getByRole("button", { name: "04 How I work" }));

  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto" });
});

test("tabs can be used with the keyboard: they are real buttons in the tab order", () => {
  render(<StoryShell />);
  openTheDoor();

  const nav = screen.getByRole("navigation", { name: "Chapters" });
  for (const tab of within(nav).getAllByRole("button")) {
    expect(tab.tagName).toBe("BUTTON");
    expect(tab.getAttribute("tabindex")).toBeNull();
  }
});

test("the progress line grows with the scroll", () => {
  const { container } = render(<StoryShell />);
  const line = container.querySelector("[aria-hidden='true']") as HTMLElement;

  const config = gsapMock.create.mock.calls
    .map((call) => call[0])
    .find((c) => c.onUpdate);
  act(() => config.onUpdate({ progress: 0.5 }));

  expect(line.style.getPropertyValue("scale")).toBe("0.5 1");
});

test("leaving the page reverts everything GSAP made", () => {
  const { unmount } = render(<StoryShell />);
  expect(gsapMock.revert).not.toHaveBeenCalled();

  unmount();
  expect(gsapMock.revert).toHaveBeenCalled();
});

test("ScrollTrigger is registered once, however many times setup is called", async () => {
  // A fresh copy of the module, so its "already registered" flag starts empty.
  vi.resetModules();
  const { setupGsap } = await import("@/components/story/gsap-setup");
  gsapMock.registerPlugin.mockClear();

  setupGsap();
  setupGsap();

  expect(gsapMock.registerPlugin).toHaveBeenCalledTimes(1);
});

// ---- Scene 0: the loader ----

const openButton = () => screen.queryByRole("button", { name: openDoorLabel });
const lockedNow = () => document.documentElement.style.overflow === "hidden";

test("scene 0 shows quote 1 and no button until the room image has loaded", () => {
  render(<StoryShell />);

  expect(screen.getByText(loaderQuote)).toBeTruthy();
  expect(openButton()).toBeNull();
});

test("the button appears when the image loads, and pressing it opens the door", () => {
  render(<StoryShell />);

  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  expect(openButton()).toBeTruthy();

  fireEvent.click(openButton()!);
  // The loader is gone: no quote, no button.
  expect(openButton()).toBeNull();
  expect(screen.queryByText(loaderQuote)).toBeNull();
});

test("scroll is locked until the door is opened, then released", () => {
  render(<StoryShell />);
  expect(lockedNow()).toBe(true);

  openTheDoor();
  expect(lockedNow()).toBe(false);
});

test("while the page is locked, scenes 1-6 cannot be reached with the keyboard (inert); scene 0 can", () => {
  const { container } = render(<StoryShell />);
  const scene = (n: number) => container.querySelector(`#scene-${n}`) as HTMLElement;

  expect(scene(0).hasAttribute("inert")).toBe(false);
  for (const n of [1, 2, 3, 4, 5, 6]) expect(scene(n).hasAttribute("inert"), `scene ${n}`).toBe(true);

  openTheDoor();
  for (const n of [0, 1, 2, 3, 4, 5, 6]) expect(scene(n).hasAttribute("inert"), `scene ${n}`).toBe(false);
});

test("chapter tabs are not on the page until the wake-up ends; the skip link is always there", () => {
  keepEyesRunning(); // the wake-up never ends in this test
  render(<StoryShell />);
  expect(screen.queryByRole("navigation", { name: "Chapters" })).toBeNull();
  expect(screen.getByRole("link", { name: /skip the tour/i })).toBeTruthy();

  openTheDoor();
  // The door is open, but the eyelids are still opening: still no tabs.
  expect(screen.queryByRole("navigation", { name: "Chapters" })).toBeNull();
  expect(screen.getByRole("link", { name: /skip the tour/i })).toBeTruthy();
});

test("when the wake-up ends, the chapter tabs appear", () => {
  render(<StoryShell />); // the default mock ends the wake-up at once
  expect(screen.queryByRole("navigation", { name: "Chapters" })).toBeNull();

  openTheDoor();
  expect(screen.getByRole("navigation", { name: "Chapters" })).toBeTruthy();
});

test("the tabs slide in from off screen, with the transition they already have", async () => {
  render(<StoryShell />);
  openTheDoor();

  // Whole class names, because the hover classes also contain "-right-tab-hidden".
  const classes = () =>
    within(screen.getByRole("navigation", { name: "Chapters" }))
      .getAllByRole("button")[1]
      .className.split(" ");
  // First they are off screen (the whole tab is outside the window)...
  expect(classes()).toContain("-right-tab-w");
  expect(classes()).toContain("transition-all");
  expect(classes()).not.toContain("-right-tab-hidden");
  // ...and one frame later they move to their place.
  await waitFor(() => expect(classes()).toContain("-right-tab-hidden"));
  expect(classes()).not.toContain("-right-tab-w");
});

test("with reduced motion the tabs are in place at once, with nothing sliding", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  const tabs = within(screen.getByRole("navigation", { name: "Chapters" })).getAllByRole("button");
  const classes = tabs[1].className.split(" ");
  expect(classes).not.toContain("-right-tab-w");
  expect(classes).toContain("-right-tab-hidden");
});

test("the skip link is a dark chip like the subtitle box, above the door and the light", () => {
  render(<StoryShell />);

  const skip = screen.getByRole("link", { name: /skip the tour/i });
  for (const name of ["z-30", "bg-void/80", "rounded-sm", "px-6", "py-2", "text-paper", "shadow-paper"]) {
    expect(skip.className).toContain(name);
  }
  // The door and light layers are z-10 and the subtitle z-20: the link is above all.
  expect(doorEl()!.className).toContain("z-10");
  expect(lightEl()!.className).toContain("z-10");
});

test("when the image fails, the page unlocks and the chapter tabs show up even though the door was never opened", () => {
  render(<StoryShell />);
  expect(screen.queryByRole("navigation", { name: "Chapters" })).toBeNull();

  fireEvent.error(screen.getByRole("img", { name: loaderImageAlt }));

  expect(screen.getByRole("navigation", { name: "Chapters" })).toBeTruthy();
});

test("the story starts at the top and stops the browser from restoring an old scroll position", () => {
  const { unmount } = render(<StoryShell />);

  expect(history.scrollRestoration).toBe("manual");
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);

  // Leaving the story (to /details, /privacy ...) gives the old setting back.
  unmount();
  expect(history.scrollRestoration).toBe("auto");
});

test("the skip link is a next/link to /details", () => {
  render(<StoryShell />);

  expect(screen.getByRole("link", { name: /skip the tour/i }).getAttribute("href")).toBe("/details");
});

test("the page keeps room for the scrollbar, so the lock ending does not change the width", () => {
  const css = readFileSync("app/globals.css", "utf8");

  expect(css).toMatch(/html\s*\{[^}]*scrollbar-gutter:\s*stable/);
});

test("an image that is already in the cache (no load event) still shows the button", () => {
  image = { complete: true, naturalWidth: 2560 };
  render(<StoryShell />);

  expect(openButton()).toBeTruthy();
  expect(lockedNow()).toBe(true);
});

test("if the image fails, the button appears and scroll unlocks", () => {
  render(<StoryShell />);
  expect(lockedNow()).toBe(true);

  fireEvent.error(screen.getByRole("img", { name: loaderImageAlt }));
  expect(openButton()).toBeTruthy();
  expect(lockedNow()).toBe(false);
});

test("an image that was already broken before React looked also unlocks", () => {
  image = { complete: true, naturalWidth: 0 };
  render(<StoryShell />);

  expect(openButton()).toBeTruthy();
  expect(lockedNow()).toBe(false);
});

test("if the image is too slow, after about 8 seconds the button appears and scroll unlocks", () => {
  vi.useFakeTimers();
  render(<StoryShell />);

  act(() => {
    vi.advanceTimersByTime(7999);
  });
  expect(openButton()).toBeNull();
  expect(lockedNow()).toBe(true);

  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(openButton()).toBeTruthy();
  expect(lockedNow()).toBe(false);
});

test("a late load after the timeout changes nothing", () => {
  vi.useFakeTimers();
  render(<StoryShell />);
  act(() => {
    vi.advanceTimersByTime(8000);
  });

  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  expect(openButton()).toBeTruthy();
  expect(lockedNow()).toBe(false);
});

test("leaving the page removes the scroll lock", () => {
  const { unmount } = render(<StoryShell />);
  expect(lockedNow()).toBe(true);

  unmount();
  expect(document.documentElement.style.overflow).toBe("");
});

test("with reduced motion: the room and quote 1 on a card, no button, no lock, tabs shown, nothing animated", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(screen.getByText(loaderQuote)).toBeTruthy();
  expect(screen.getByRole("img", { name: loaderImageAlt })).toBeTruthy();
  expect(openButton()).toBeNull();
  expect(lockedNow()).toBe(false);
  expect(screen.getByRole("navigation", { name: "Chapters" })).toBeTruthy();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
});

// ---- Scene 0: the eyes open ----

// The wake-up timeline never ends, so the eyelids and the light stay on the page.
function keepEyesRunning() {
  finishWakeUp(false);
}

const eyelids = () => document.querySelectorAll("[data-eyelid]");
// Every value that GSAP was asked to animate, from all to() calls.
const toVars = () => gsapMock.to.mock.calls.map((call) => call[1]);
// The wake-up tweens that moved one lid, in time order.
const lidSteps = (which: "upper" | "lower") =>
  wakeSteps.filter(
    (step) => (step.target as HTMLElement)?.dataset?.eyelid === which,
  );
const upperLidSteps = () => lidSteps("upper");
const lowerLidSteps = () => lidSteps("lower");
const travel = (openness: number) => openness * lidTravelFull;

test("pressing the button fades the loader, then runs the wake-up and types the subtitle", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  expect(eyelids()).toHaveLength(2);
  const vars = toVars();
  expect(vars.some((v) => v.opacity === 0)).toBe(true); // loader fade
  expect(vars.some((v) => v.letters === doorCaption.length)).toBe(true); // typing
  // The room is blurry from the start, and will-change is set only now.
  expect(gsapMock.set).toHaveBeenCalledWith(expect.anything(), {
    filter: `blur(${eyesBlurPx.wide}px)`,
    willChange: "filter",
  });
});

test("the wake-up goes: half open, sink, blink, open again, wide open (numbers from motion.ts)", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const order = [eyes.wake, eyes.droop, eyes.blink, eyes.reopen, eyes.full];
  const upper = upperLidSteps();
  const lower = lowerLidSteps();
  expect(upper.map((step) => step.at)).toEqual(
    order.map((step) => wakeStart + step.at),
  );
  expect(upper.map((step) => step.vars.yPercent)).toEqual(
    order.map((step) => 0 - travel(step.openness)),
  );
  expect(upper.map((step) => step.vars.duration)).toEqual(
    order.map((step) => step.duration),
  );
  // The lower lid mirrors the upper one.
  expect(lower.map((step) => step.at)).toEqual(
    order.map((step) => wakeStart + step.at),
  );
  expect(lower.map((step) => step.vars.yPercent)).toEqual(
    order.map((step) => travel(step.openness)),
  );
  // Fully open means 125%: the ellipse at the lid's edge leaves the screen too.
  expect(travel(eyes.full.openness)).toBe(125);
  // The blink really shuts both lids.
  expect(upper[2].vars.yPercent).toBe(0);
  // The five steps follow each other without a gap or an overlap.
  order.slice(1).forEach((step, index) => {
    expect(step.at).toBeCloseTo(order[index].at + order[index].duration);
  });
});

test("the blur goes to sharp in jumps while the eyes open fully, and leaves nothing inline", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const blur = wakeSteps.find((step) => step.vars.filter !== undefined && step.vars.clearProps !== undefined)!;
  expect(blur.at).toBe(wakeStart + eyes.full.at);
  expect(blur.vars.filter).toBe("blur(0px)");
  expect(blur.vars.duration).toBe(eyes.full.duration);
  expect(blur.vars.ease).toBe(`steps(${blurSteps.wide})`);
  expect(blur.vars.clearProps).toBe("filter,willChange");
});

test("on a narrow screen the room is still blurry, with a smaller blur and fewer jumps", () => {
  setReducedMotion(false, false);
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  expect(gsapMock.set).toHaveBeenCalledWith(expect.anything(), {
    filter: `blur(${eyesBlurPx.narrow}px)`,
    willChange: "filter",
  });
  const blur = wakeSteps.find((step) => step.vars.filter !== undefined && step.vars.clearProps !== undefined)!;
  expect(blur.vars.ease).toBe(`steps(${blurSteps.narrow})`);
  expect(eyelids()).toHaveLength(2);
});

test("the eyelids never take clicks while they are open or closing", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  for (const lid of eyelids()) {
    expect(lid.className).toContain("pointer-events-none");
  }
});

test("once the wake-up ends, the eyelids are removed from the page", () => {
  render(<StoryShell />); // the default mock ends the wake-up at once
  openTheDoor();

  expect(eyelids()).toHaveLength(0);
});

const lightEl = () => document.querySelector("[data-door-light]");
const doorEl = () => document.querySelector("[data-door]");
// The tweens of the door sequence, found by what they move.
const stepsOn = (selector: string) =>
  wakeSteps.filter((step) => (step.target as HTMLElement | null)?.matches?.(selector));
const doorTurns = () =>
  wakeSteps.filter((step) => step.vars.rotationY !== undefined);

test("the door is a photo, on the page (invisible) from the start so it can load in advance", () => {
  render(<StoryShell />); // the loader is still showing: nobody pressed yet

  expect((doorEl() as HTMLElement).style.opacity).toBe("0");
  const photos = doorEl()!.querySelectorAll("img");
  expect(photos).toHaveLength(2); // still jambs + the turning door
  photos.forEach((photo) => {
    expect(photo.getAttribute("src")).toBe("/story/door-tall.webp");
  });
  // Hidden from screen readers until the door opens; the leaf has the alt text.
  expect(doorEl()!.getAttribute("aria-hidden")).toBe("true");
  expect(
    doorEl()!.querySelector("[data-door-leaf] img")!.getAttribute("alt"),
  ).toBe(doorImageAlt);
});

test("pressing the button shows the door in front of cream light, neither takes clicks", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  expect(lightEl()!.className).toContain("pointer-events-none");
  expect(doorEl()!.className).toContain("pointer-events-none");
  expect(doorEl()!.getAttribute("aria-hidden")).toBe("false");
  expect((lightEl() as HTMLElement).style.opacity).toBe("0");
});

test("the door photo box is as wide as the screen, taller than it, and centred up and down", () => {
  render(<StoryShell />);

  const box = doorEl()!.querySelector("[data-door-box]") as HTMLElement;
  for (const name of ["w-full", "min-h-door", "aspect-door", "top-1/2", "-translate-y-1/2"]) {
    expect(box.className).toContain(name);
  }
});

test("while the door swings, the shrinking free edge of the photo still covers the screen top and bottom", () => {
  // The numbers come from the real files: the photo's shape and the perspective.
  const css = readFileSync("app/globals.css", "utf8");
  const perspective = Number(/--perspective-door:\s*(\d+)px/.exec(css)![1]);
  const [aspectW, aspectH] = /--aspect-door:\s*(\d+)\s*\/\s*(\d+)/.exec(css)!.slice(1).map(Number);

  const doorMinHeight = Number(/--door-min-height:\s*(\d+)%/.exec(css)![1]) / 100;

  // Desktops and phones/tablets in portrait (the box is only as tall as the screen there).
  for (const [width, height] of [
    [1920, 1080], [1280, 720], [2560, 1440], [1440, 900],
    [390, 844], [390, 667], [360, 640], [768, 1024], [820, 1180], [1024, 1366],
  ]) {
    const boxHeight = Math.max(height * doorMinHeight, (width * aspectH) / aspectW);
    // The free edge is this far from the hinge, and moves away from the viewer.
    const reach = (width * (doorPhoto.hingeAt - doorPhoto.doorLeft)) / 100;
    const away = reach * Math.sin((door.swingDegrees * Math.PI) / 180);
    const edgeHeight = (boxHeight * perspective) / (perspective + away);
    expect(edgeHeight, `${width}x${height}`).toBeGreaterThanOrEqual(height);
  }
});

test("the jambs stay still and the door turns around the hinge, both cut from the same photo", () => {
  render(<StoryShell />);

  const frame = doorEl()!.querySelector("[data-door-frame]") as HTMLElement;
  const leaf = doorEl()!.querySelector("[data-door-leaf]") as HTMLElement;
  // The leaf is the middle of the photo; the hinge is at its right edge.
  expect(leaf.style.clipPath).toBe(
    `inset(0px ${doorRightJamb}% 0px ${doorPhoto.doorLeft}%)`, // jsdom writes 0 as 0px
  );
  expect(leaf.style.transformOrigin).toBe(`${doorPhoto.hingeAt}% 50%`);
  // The jambs are the two sides of the photo, without the middle.
  // Each jamb reaches a little under the leaf, so the two clipped layers do not
  // meet on one line (a seam showed there on a phone, at 7.7% and 92.8%).
  expect(frame.style.clipPath).toContain(`${doorJambs.left}% 0`);
  expect(frame.style.clipPath).toContain(`${doorJambs.right}% 100%`);
  expect(doorJambs.left).toBeGreaterThan(doorPhoto.doorLeft);
  expect(doorJambs.right).toBeLessThan(doorPhoto.hingeAt);
  expect(doorJambs.left - doorPhoto.doorLeft).toBeCloseTo(doorSeamOverlap, 5);
  // At least one CSS px on the narrowest phone (360 wide), less than 3 px on a 390 one.
  expect((360 * doorSeamOverlap) / 100).toBeGreaterThanOrEqual(1);
  expect((390 * doorSeamOverlap) / 100).toBeLessThan(3);
  // The door is not flipped for a right hinge.
  expect(leaf.parentElement!.getAttribute("style") ?? "").not.toContain("scaleX");
});

test("with the hinge switched to the left, the whole picture is flipped", () => {
  const settings = door as { hinge: string };
  settings.hinge = "left";
  try {
    render(<StoryShell />);
    const leaf = doorEl()!.querySelector("[data-door-leaf]") as HTMLElement;
    expect(leaf.parentElement!.getAttribute("style")).toContain("scaleX(-1)");
  } finally {
    settings.hinge = "right";
  }
});

test("if the door photo fails to load, a plain dark wood colour is used and the sequence still plays", () => {
  keepEyesRunning();
  render(<StoryShell />);
  for (const photo of doorEl()!.querySelectorAll("img")) fireEvent.error(photo);

  expect(doorEl()!.querySelectorAll("img")).toHaveLength(0);
  expect(doorEl()!.querySelector("[data-door-leaf]")!.className).toContain("bg-wood-dark");
  openTheDoor(); // not stuck: the door still opens
  expect(doorTurns()).toHaveLength(2);
});

test("the door sequence: appear, rattle, creak open slowly, pause, swing fast (numbers from motion.ts)", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const appear = stepsOn("[data-door]").find((step) => step.vars.opacity === 1)!;
  expect(appear.at).toBe(door.appearAt);
  // The rattle: a few pixels, back and forth, about 0.3 seconds in total.
  const rattle = wakeSteps.find((step) => step.vars.x !== undefined)!;
  expect(rattle.at).toBe(door.shakeAt);
  expect(rattle.vars.x).toBe(door.shakePx);
  expect(rattle.vars.yoyo).toBe(true);
  expect(rattle.vars.repeat).toBe(door.shakeRepeats);
  expect(
    (rattle.vars.duration as number) * (door.shakeRepeats + 1),
  ).toBeCloseTo(door.shakeDuration);

  const [ajar, swing] = doorTurns();
  expect(ajar.at).toBe(door.ajarAt);
  expect(ajar.vars.duration).toBe(door.ajarDuration);
  expect(ajar.vars.rotationY).toBe(doorAway * door.ajarDegrees);
  expect(swing.at).toBe(swingAt);
  expect(swing.vars.duration).toBe(door.swingDuration);
  expect(swing.vars.rotationY).toBe(doorAway * door.swingDegrees);
  // Slow then fast, with the pause in between.
  expect(ajar.vars.duration).toBeGreaterThanOrEqual(swing.vars.duration as number);
  expect(swing.at).toBeCloseTo(ajar.at + (ajar.vars.duration as number) + door.pauseDuration);
  // The hinge is on the right: the free (left) edge swings away from the viewer.
  expect(door.hinge).toBe("right");
  expect(doorAway).toBeLessThan(0);
});

test("the light is full as soon as the door is shown, the door gets darker as it opens, then both fade as the wake-up starts", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const light = stepsOn("[data-door-light]");
  // One step: full brightness at once, after the door has finished appearing
  // and before it starts to open (so it cannot leak, and is not grey).
  const on = light.find((step) => step.vars.opacity === 1)!;
  expect(light).toHaveLength(1);
  expect(on.vars.duration).toBe(0);
  expect(on.at).toBe(lightAt);
  expect(lightAt).toBe(door.appearAt + door.appearDuration);
  expect(lightAt).toBeLessThan(door.ajarAt);
  const shade = stepsOn("[data-shade]");
  expect(shade.map((step) => step.vars.opacity)).toEqual([door.ajarShade, door.swingShade]);
  const fade = wakeSteps.find(
    (step) => Array.isArray(step.target) && step.vars.opacity === 0,
  )!;
  expect(fade.at).toBe(wakeStart);
  expect(fade.vars.duration).toBe(door.fadeDuration);
  expect(fade.target).toContain(lightEl());
  expect(fade.target).toContain(doorEl());
  // The wake-up (first lid step) starts at the same moment.
  expect(upperLidSteps()[0].at).toBe(fade.at);
});

test("after the swing the screen stays white for door.whiteHold seconds, then the fade and the wake-up start", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const [, swing] = doorTurns();
  const swingEnd = (swing.at as number) + (swing.vars.duration as number);
  expect(door.whiteHold).toBe(1.2);
  expect(wakeStart).toBeCloseTo(swingEnd + door.whiteHold);
  // Nothing touches the light between the end of the swing and the fade: it
  // stays at full brightness (the door is fully open).
  const lightTweens = wakeSteps.filter(
    (step) =>
      step.target === lightEl() ||
      (Array.isArray(step.target) && step.target.includes(lightEl())),
  );
  const between = lightTweens.filter((step) => step.at > swingEnd && step.at < wakeStart);
  expect(between).toHaveLength(0);
  // The fade and the first lid step start together, after the hold.
  expect(upperLidSteps()[0].at).toBeCloseTo(wakeStart);
  // Total: swing end (2.7) + hold (1.2) + the 5 second wake-up = 8.9 seconds.
  const total = wakeStart + eyes.full.at + eyes.full.duration;
  expect(total).toBeCloseTo(8.9);
});

test("the subtitle starts with the creak, so it can be read over the door", () => {
  render(<StoryShell />);
  openTheDoor();

  expect(captionDelay).toBe(door.ajarAt);
  const typing = gsapMock.to.mock.calls.find((call) => call[1].letters !== undefined)!;
  expect(typing[1].delay).toBe(captionDelay);
});

test("once the wake-up ends, the door and the light are removed too", () => {
  render(<StoryShell />);
  openTheDoor();

  expect(lightEl()).toBeNull();
  expect(doorEl()).toBeNull();
});

test("the door and the light are not used with reduced motion", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(lightEl()).toBeNull();
  expect(doorEl()).toBeNull();
});

test("the button is plain text (no frame, no icon) that fades in and out until pressed", () => {
  render(<StoryShell />);
  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));

  const button = openButton()!;
  expect(button.className).not.toContain("rounded-full");
  expect(button.className).not.toContain("bg-paper");
  expect(button.className).toContain("focus-visible:outline-2");
  expect(button.querySelector("svg")).toBeNull();
  const pulse = gsapMock.to.mock.calls.find(
    (call) => call[0] === button && call[1].repeat === -1,
  );
  expect(pulse![1]).toMatchObject({
    opacity: buttonPulse.low,
    duration: buttonPulse.seconds,
    yoyo: true,
  });
});

test("pressing the button stops the blinking", () => {
  render(<StoryShell />);
  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  const callsBefore = gsapMock.revert.mock.calls.length;

  fireEvent.click(openButton()!);

  // The context that held the blinking was reverted (it ends the repeat).
  expect(gsapMock.revert.mock.calls.length).toBeGreaterThan(callsBefore);
});

test("screen readers get the whole subtitle at once", () => {
  render(<StoryShell />);
  openTheDoor();

  // One copy is announced (sr-only); the typed and spacer copies are hidden.
  const announced = screen.getAllByText(doorCaption).filter(
    (el) => el.getAttribute("aria-hidden") !== "true",
  );
  expect(announced).toHaveLength(1);
  expect(announced[0].className).toContain("sr-only");
});

test("the door subtitle is hidden when the eyes start to open (it belongs to the door only)", () => {
  keepEyesRunning();
  render(<StoryShell />);
  openTheDoor();

  const box = document.querySelector("[data-door-caption]");
  expect(box).not.toBeNull();
  // It types in with the creak, and it is faded out (and hidden from screen
  // readers) exactly when the door fades and the eyes begin.
  expect(
    gsapMock.to.mock.calls.some((c) => c[0] === box && c[1].opacity === 1 && c[1].delay === captionDelay),
  ).toBe(true);
  const hide = wakeSteps.find((step) => step.target === box)!;
  expect(hide.vars.autoAlpha).toBe(0);
  expect(hide.at).toBe(wakeStart);
  // No tween of the eye phase brings the subtitle back.
  expect(wakeSteps.filter((step) => step.target === box)).toHaveLength(1);
});

test("with reduced motion there is no subtitle (no door to hear), no eyelids and no blur", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(screen.queryByText(doorCaption)).toBeNull();
  expect(eyelids()).toHaveLength(0);
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  // Scene 2 sets the angle of its handwriting with gsap.set even with reduced
  // motion (the sentences are tilted there too); nothing else is set.
  expect(
    gsapMock.set.mock.calls.filter(
      (call) => !Object.keys(call[1]).every((key) => key === "rotation" || key === "transformOrigin"),
    ),
  ).toHaveLength(0);
  expect(gsapMock.to).not.toHaveBeenCalled();
});

test("leaving in the middle of the eyes opening reverts everything and leaves nothing behind", () => {
  vi.useFakeTimers();
  keepEyesRunning(); // the tweens never finish
  const { unmount } = render(<StoryShell />);
  openTheDoor();
  expect(eyelids()).toHaveLength(2);
  gsapMock.revert.mockClear();

  unmount();

  expect(gsapMock.revert).toHaveBeenCalled();
  expect(eyelids()).toHaveLength(0);
  expect(document.documentElement.style.overflow).toBe("");
  expect(vi.getTimerCount()).toBe(0);
});

// ---- Scene 1: the desk ----

const sceneOne = () => document.getElementById("scene-1")!;
const deskTrack = () => sceneOne().querySelector("[data-desk-track]") as HTMLElement;
const deskStage = () => sceneOne().querySelector("[data-desk-stage]") as HTMLElement;
// Every tween that has a scrollTrigger setting (the camera and the entrance).
const scrolled = (method: "to" | "from") =>
  gsapMock[method].mock.calls.filter((call) => call[1]?.scrollTrigger);

// Width of a WebP file, from its header (no image library needed).
function webpWidth(path: string) {
  const file = readFileSync(path);
  const kind = file.toString("ascii", 12, 16);
  if (kind === "VP8 ") return file.readUInt16LE(26) & 0x3fff;
  if (kind === "VP8X") return 1 + file.readUIntLE(24, 3);
  throw new Error(`unexpected WebP type ${kind}`);
}

// Width and height of a lossy WebP file, from its header.
function webpSize(path: string) {
  const file = readFileSync(path);
  if (file.toString("ascii", 12, 16) !== "VP8 ") throw new Error(`unexpected WebP type in ${path}`);
  return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
}

test("scene 1 shows the desk, the chapter card with the Owner's name as the one h1, and the hint", () => {
  render(<StoryShell />);
  const scene = within(sceneOne());

  const h1 = scene.getAllByRole("heading", { level: 1 });
  expect(h1).toHaveLength(1);
  expect(h1[0].textContent).toBe(site.name);
  expect(document.querySelectorAll("h1")).toHaveLength(1); // one on the whole page
  expect(scene.getByText(`${chapterLabel} 01`)).toBeTruthy();
  expect(scene.getByRole("heading", { level: 2 }).textContent).toBe("What I've built");
  expect(scene.getByText(comeCloserHint)).toBeTruthy();
  // The photo has alt text, without any name, and the quote is not shown.
  const photo = scene.getByRole("img", { name: deskImageAlt });
  expect(photo.getAttribute("alt")).not.toContain(site.name);
});

test("the card is tilted +2 degrees like Figma, taped, and made of paper tokens", () => {
  render(<StoryShell />);

  const card = sceneOne().querySelector("h2")!.parentElement as HTMLElement;
  expect(card.className).toContain("tilt-right");
  expect(card.className).not.toContain("tilt-left");
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/--tilt-right:\s*2deg/);
  expect(card.className).toContain("bg-paper");
  expect(card.querySelector("[class*='bg-tape']")).toBeTruthy();
});

test("the camera is scrubbed by the scroll and grows the picture around the laptop", () => {
  render(<StoryShell />);

  const cameraEl = sceneOne().querySelector("[data-desk-camera]");
  const camera = scrolled("to").find((call) => call[0] === cameraEl && call[1].scale !== undefined)!;
  expect(camera[1].scale).toBe(deskZoom.finalScale);
  expect(camera[1].ease).toBe(deskCameraEase);
  expect(camera[1].transformOrigin).toBe(`${deskCamera.originX}% ${deskCamera.originY}%`);
  const trigger = camera[1].scrollTrigger;
  expect(trigger.trigger === deskTrack()).toBe(true); // (not toEqual: it would walk the whole page)
  expect(trigger.start).toBe("top top");
  expect(trigger.end).toBe("bottom bottom");
  expect(trigger.scrub).toBe(deskCamera.scrub);
});

test("the camera walks to the desk (sharp photo), then zooms into the laptop screen", () => {
  expect(deskScaleAt(0)).toBe(1);
  expect(deskScaleAt(deskZoom.walkEnd)).toBeCloseTo(deskCamera.scale);
  expect(deskScaleAt(deskZoom.zoomEnd)).toBeCloseTo(deskZoom.finalScale);
  expect(deskScaleAt(1)).toBeCloseTo(deskZoom.finalScale);
  // Never goes backwards while scrolling down.
  let before = 0;
  for (let step = 0; step <= 100; step++) {
    const scale = deskScaleAt(step / 100);
    expect(scale).toBeGreaterThanOrEqual(before);
    before = scale;
  }
  // The ease turns that into 0..1 for the one tween (1 to finalScale).
  expect(deskCameraEase(0)).toBe(0);
  expect(deskCameraEase(1)).toBeCloseTo(1);
  // The photo alone is sharp up to scale 2 on a 1920 px screen (3840 / 1920).
  expect(deskCamera.scale).toBeLessThanOrEqual(2);
  expect(deskZoom.walkEnd).toBeLessThan(deskZoom.zoomEnd);
  expect(deskZoom.zoomEnd).toBeLessThanOrEqual(deskPolaroids.at);
});

test("at full zoom the laptop screen sits in the middle of the stage, where the DOM screen is", () => {
  const { finalScale } = deskZoom;
  const onStage = (center: number, origin: number) => origin + finalScale * (center - origin);
  expect(onStage(deskScreen.onPhoto.centerX, deskCamera.originX)).toBeCloseTo(50, 0);
  expect(onStage(deskScreen.onPhoto.centerY, deskCamera.originY)).toBeCloseTo(50, 0);
  // The DOM screen starts as small as the display on the photo...
  expect(deskScreenStart.scale).toBeCloseTo(1 / finalScale);
  // ...and, moved by xPercent/yPercent, its middle is on the display's middle:
  // the gap (as % of the photo) between the display and the stage middle,
  // measured in screens, comes back to the same number.
  const boxWidth = deskScreenFinalWidth; // share of the photo's width
  const boxHeight = (boxWidth * deskPhoto.width) / deskScreenAspect / deskPhoto.height; // share of its height
  expect((deskScreenStart.xPercent / 100) * boxWidth * 100).toBeCloseTo(deskScreen.onPhoto.centerX - 50, 5);
  expect((deskScreenStart.yPercent / 100) * boxHeight * 100).toBeCloseTo(deskScreen.onPhoto.centerY - 50, 5);
});

test("the DOM screen is inside the real laptop display, with a dark edge, in the shape of the display", () => {
  // The display measured on room-desk-3840.webp (the lid is x 41.6 to 61.2 %,
  // y 46.4 to 71.1 %; the display inside its bezel is x 41.9 to 60.9 %, y 47.4 to 70.0 %).
  const { centerX, centerY, width, height } = deskScreen.onPhoto;
  expect(centerX - width / 2).toBeGreaterThanOrEqual(41.6);
  expect(centerX + width / 2).toBeLessThanOrEqual(61.2);
  expect(centerY - height / 2).toBeGreaterThanOrEqual(46.4);
  expect(centerY + height / 2).toBeLessThanOrEqual(71.1);
  // The DOM screen covers less than the display: a dark edge shows round it.
  expect(deskScreen.inset).toBeLessThan(1);
  expect(deskScreen.inset).toBeGreaterThan(0.9);
  // Its shape is the display's shape (a laptop display, about 16:10).
  expect(deskScreenAspect).toBeGreaterThan(1.4);
  expect(deskScreenAspect).toBeLessThan(1.7);
  // At scale 1 its width on the photo is inset x the display's width.
  expect(deskScreenFinalWidth / deskZoom.finalScale).toBeCloseTo((width * deskScreen.inset) / 100);
});

test("the camera layer has the photo's own shape, so places given in % of the photo are right on any window", () => {
  render(<StoryShell />);

  const camera = sceneOne().querySelector("[data-desk-camera]") as HTMLElement;
  expect(camera.style.aspectRatio.replace(/\s/g, "")).toBe(`${deskPhoto.width}/${deskPhoto.height}`);
  // The stage covered, like object-cover: the wider of the stage and 100vh x 3840/2143.
  expect(camera.style.width).toBe(`max(100%, ${Number(((100 * 3840) / 2143).toFixed(3))}vh)`);
  expect(deskPhoto.width / deskPhoto.height).toBeCloseTo(3840 / 2143);
});

test("the DOM screen grows with the camera and fades in after the photo is at its sharpest", () => {
  render(<StoryShell />);

  const screenBox = sceneOne().querySelector("[data-desk-screen]") as HTMLElement;
  expect(screenBox.className).toContain("opacity-0"); // hidden until GSAP fades it in
  expect(screenBox.contains(sceneOne().querySelector("[data-laptop-screen]"))).toBe(true);
  expect(screenBox.closest("[data-desk-camera]")).toBeNull(); // a sibling, so its text keeps its size

  const set = gsapMock.set.mock.calls.find((call) => call[0] === screenBox)!;
  expect(set[1]).toMatchObject(deskScreenStart);
  const grow = scrolled("to").find((call) => call[0] === screenBox && call[1].scale !== undefined)!;
  expect(grow[1]).toMatchObject({ scale: 1, xPercent: 0, yPercent: 0 });
  expect(grow[1].ease).toBe(deskCameraEase);
  expect(grow[1].scrollTrigger.scrub).toBe(deskCamera.scrub);

  const fade = scrolled("to").find((call) => call[0] === screenBox && call[1].opacity !== undefined)!;
  expect(fade[1].opacity).toBe(1);
  const ease = fade[1].ease as (progress: number) => number;
  expect(ease(deskScreen.fadeStart)).toBe(0);
  expect(ease(deskScreen.fadeEnd)).toBe(1);
  expect(deskScreen.fadeStart).toBeGreaterThanOrEqual(deskZoom.walkEnd);
  expect(deskScreenFadeEase).toBe(ease);
});

test("the chapter card fades away while the screen takes over, without fighting its own entrance", () => {
  render(<StoryShell />);

  const card = sceneOne().querySelector("h2")!.parentElement as HTMLElement;
  const wrapper = card.parentElement as HTMLElement;
  const fade = scrolled("to").find((call) => call[0] === wrapper)!;
  expect(fade[1].opacity).toBe(0);
  expect(fade[1].ease).toBe(deskScreenFadeEase);
  // The entrance tweens the card itself, not the wrapper.
  expect(scrolled("from").some((call) => call[0] === wrapper)).toBe(false);
});

test("the entrance plays once: the card falls, then the tape, then the hint and the arrow", () => {
  render(<StoryShell />);

  const entrance = scrolled("from").filter(
    (call) => call[1].scrollTrigger.start === deskEntrance.start,
  );
  expect(entrance).toHaveLength(4);
  for (const call of entrance) {
    expect(call[1].scrollTrigger).toMatchObject({ once: true, start: deskEntrance.start });
  }
  const [card, tape, hint, arrow] = entrance;
  expect(card[1].y).toBe(-deskEntrance.fall);
  expect(tape[1].delay).toBe(deskEntrance.cardDuration); // after the card landed
  expect(hint[1].delay).toBeGreaterThan(tape[1].delay + tape[1].duration);
  expect(arrow[1].delay).toBeGreaterThan(hint[1].delay);
});

test("the camera never shows an edge of the picture, and the picture is sharp enough", () => {
  // Growing a picture around a point inside it keeps it covering the screen.
  expect(deskCamera.scale).toBeGreaterThanOrEqual(1);
  for (const origin of [deskCamera.originX, deskCamera.originY]) {
    expect(origin).toBeGreaterThanOrEqual(0);
    expect(origin).toBeLessThanOrEqual(100);
  }
  for (const size of [1000, 1920, 2560]) {
    const left = -(deskCamera.scale - 1) * (deskCamera.originX / 100) * size;
    const right = size + (deskCamera.scale - 1) * (1 - deskCamera.originX / 100) * size;
    expect(left).toBeLessThanOrEqual(0);
    expect(right).toBeGreaterThanOrEqual(size);
  }
  // At full zoom a 1920 px screen needs 1920 x scale pixels of picture (the
  // 3840 px photo is sharp up to scale 2 on a 1920 px screen).
  const width = webpWidth("public/story/rooms/room-desk-3840.webp");
  expect(width).toBeGreaterThanOrEqual(1920 * deskCamera.scale);
  expect(deskCamera.scale).toBe(2);
});

test("the hint and the arrow fade out before the zoom pushes them off the screen", () => {
  render(<StoryShell />);

  // The hint and arrow are in the camera layer (they pan and zoom with the
  // photo, so the arrow keeps pointing at the laptop) inside a fading wrapper.
  const hints = sceneOne().querySelector("[data-desk-hints]") as HTMLElement;
  expect(hints.closest("[data-desk-camera]")).toBeTruthy();
  const fade = scrolled("to").find((call) => call[0] === hints)!;
  expect(fade[1].opacity).toBe(0);
  expect(fade[1].scrollTrigger.scrub).toBe(deskCamera.scrub);
  // Not faded at the start of the scroll, gone at hintFadeEnd, still gone after.
  const ease = fade[1].ease as (progress: number) => number;
  expect(ease(0)).toBe(0);
  expect(ease(deskCamera.hintFadeEnd)).toBe(1);
  expect(ease(1)).toBe(1);

  // Where things are on the screen (% of the screen) for a camera scale.
  const zoomed = (x: number, origin: number, scale: number) => origin + scale * (x - origin);
  const at = deskScaleAt(deskCamera.hintFadeEnd);
  // The hint's left edge is still on the screen...
  expect(zoomed(deskLayout.hint.left, deskCamera.originX, at)).toBeGreaterThanOrEqual(0);
  // ...and the arrow is wholly on the screen (left, right and bottom ends).
  const arrowRight = deskLayout.arrow.left + deskLayout.arrow.width;
  const arrowHeight = (deskLayout.arrow.width * 1280 * (deskLayout.arrow.file.height / deskLayout.arrow.file.width)) / 720;
  expect(zoomed(deskLayout.arrow.left, deskCamera.originX, at)).toBeGreaterThanOrEqual(0);
  expect(zoomed(arrowRight, deskCamera.originX, at)).toBeLessThanOrEqual(100);
  expect(zoomed(deskLayout.arrow.top + arrowHeight, deskCamera.originY, at)).toBeLessThanOrEqual(100);
  // At full zoom the hint would be off the screen: that is why it fades.
  expect(zoomed(deskLayout.hint.left, deskCamera.originX, deskZoom.finalScale)).toBeLessThan(0);
});

test("the come closer arrow is short, starts after the text and stops well before the laptop", () => {
  const svg = readFileSync("public/story/arrow-to-laptop.svg", "utf8");
  const { file, left, top, width } = deskLayout.arrow;
  // The file's own size matches what the component says (so nothing is stretched).
  expect(svg).toContain(`width="${file.width}" height="${file.height}"`);
  const path = svg.match(/id="Vector" d="M([\d.]+) ([\d.]+)C[^"]*? ([\d.]+) ([\d.]+)"/)!;
  const [startX, startY, tipX, tipY] = path.slice(1).map(Number);
  // The start is where the old arrow started (right after the text).
  expect(startX).toBeCloseTo(7.5, 1);
  expect(startY).toBeCloseTo(5.5, 1);
  // The tip, as % of the 1280x720 picture.
  const scale = width / file.width; // % of the picture's width per SVG px
  const tipLeft = left + tipX * scale;
  const tipTop = top + tipY * scale * (1280 / 720);
  // The laptop's lower left corner is at about 41% / 77% (see deskLayout). The
  // tip stops at least 4% of the picture's width short of it: far more than
  // twice the line width (3px of 1280 is 0.23%).
  expect(41.0 - tipLeft).toBeGreaterThanOrEqual(4);
  expect(tipTop).toBeLessThan(77);
  // Shorter than the old arrow (it ended at 230.5 of 238 px).
  expect(tipX).toBeLessThan(200);
});

test("the desk photo is within the size budget and is loaded eagerly, without priority", () => {
  expect(statSync("public/story/rooms/room-desk-3840.webp").size).toBeLessThanOrEqual(300 * 1024);
  const source = readFileSync("components/story/SceneOne.tsx", "utf8");
  expect(source).toContain('loading="eager"');
  expect(source).not.toContain("priority");
});

test("the scene is 500vh tall with a sticky stage, and no parent clips it (sticky would stop working)", () => {
  render(<StoryShell />);

  expect(deskTrack().className).toContain("h-desk-scroll");
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--spacing-desk-scroll:\s*500vh/);
  for (const name of ["sticky", "top-0", "h-screen"]) {
    expect(deskStage().className).toContain(name);
  }
  // From the track up to <body>: no overflow class and no overflow style.
  for (let el = deskTrack().parentElement; el && el !== document.documentElement; el = el.parentElement) {
    expect(el.className, el.tagName).not.toMatch(/overflow-(hidden|auto|scroll|clip)/);
    expect(el.style.overflow, el.tagName).toBe("");
  }
});

test("with reduced motion scene 1 is still: one screen tall, card and hint visible, nothing animated", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(deskTrack().className).toContain("h-screen");
  expect(deskTrack().className).not.toContain("h-desk-scroll");
  expect(within(sceneOne()).getByText(comeCloserHint)).toBeTruthy();
  expect(within(sceneOne()).getByRole("heading", { level: 1 })).toBeTruthy();
  expect(scrolled("to")).toHaveLength(0);
  expect(scrolled("from")).toHaveLength(0);
});

// ---- Scene 1: the laptop screen and the three Polaroids ----

const polaroidList = () => within(sceneOne()).getByRole("list");

test("the three Polaroids are real text in the DOM: exact titles and lines from the content draft", () => {
  render(<StoryShell />);

  expect(storyProjects.map((project) => project.title)).toEqual([
    "Portfolio",
    "AI Hackathon",
    "CEDT Capstone",
  ]);
  const items = within(polaroidList()).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  storyProjects.forEach((project, index) => {
    const item = within(items[index]);
    expect(item.getByRole("heading", { level: 3 }).textContent).toBe(project.title);
    expect(item.getByText(project.text)).toBeTruthy();
    // Nothing hides the text from a screen reader.
    for (let el: HTMLElement | null = items[index]; el && el !== document.body; el = el.parentElement) {
      expect(el.getAttribute("aria-hidden"), el.tagName).not.toBe("true");
    }
  });
  // Round 1: no stack lines and no placeholders from the Figma frame.
  expect(sceneOne().textContent).not.toContain("[[TODO");
  expect(sceneOne().textContent).not.toContain("Next.js");
  expect(within(sceneOne()).queryByText("Projects")).toBeNull();
});

test("each Polaroid is a paper frame with a piece of tape, tilted like Figma, built from tokens", () => {
  render(<StoryShell />);

  const items = within(polaroidList()).getAllByRole("listitem");
  const tilts = ["tilt-right-lg", "tilt-left", "tilt-right-sm"]; // +3, -2, +1 degrees
  const tapes = ["bg-sticky-yellow", "bg-sticky-blue", "bg-sticky-pink"];
  items.forEach((item, index) => {
    const card = item.firstElementChild as HTMLElement;
    expect(card.className).toContain("bg-paper");
    expect(card.className).toContain(tilts[index]);
    expect(card.querySelector(`[class*='${tapes[index]}']`)).toBeTruthy();
    expect(card.querySelectorAll("img")).toHaveLength(1); // one screenshot per Polaroid
  });
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/--color-screen:\s*#f7f0de/);
});

test("the Polaroids are all hidden first (set), then fly in one after another (to) once the zoom is done, and stay in the DOM", () => {
  render(<StoryShell />);

  const items = within(polaroidList()).getAllByRole("listitem");
  const cards = items.map((item) => item.firstElementChild);
  const sameCards = (call: unknown[]) =>
    Array.isArray(call[0]) && call[0].length === 3 && call[0].every((t, i) => t === cards[i]); // (=== : toEqual would walk the page)

  // Not `from`: it reads its end values back from the page, which a CSS
  // transition can turn into a half-way value.
  expect(scrolled("from").some(sameCards)).toBe(false);
  const hide = gsapMock.set.mock.calls.find(sameCards)!;
  expect(hide).toBeTruthy();
  expect(hide[1]).toMatchObject({ opacity: 0, y: deskPolaroids.fly });
  const flight = scrolled("to").find(sameCards)!;
  expect(flight).toBeTruthy();
  // The hiding comes before the flight is made.
  const order = (mock: { mock: { invocationCallOrder: number[]; calls: unknown[][] } }, call: unknown[]) =>
    mock.mock.invocationCallOrder[mock.mock.calls.indexOf(call)];
  expect(order(gsapMock.set, hide)).toBeLessThan(order(gsapMock.to, flight));
  expect(flight[1].opacity).toBe(1);
  expect(flight[1].y).toBe(0);
  expect(flight[1].stagger).toBe(deskPolaroids.stagger);
  expect(flight[1].duration).toBe(deskPolaroids.duration);
  expect(flight[1].scrollTrigger.trigger === deskTrack()).toBe(true);
  expect(flight[1].scrollTrigger.once).toBe(true);
  // The start is a function of the track height, so a resize is handled.
  expect(flight[1].scrollTrigger.invalidateOnRefresh).toBe(true);
  expect(typeof flight[1].scrollTrigger.start).toBe("function");
  expect(flight[1].scrollTrigger.start()).toMatch(/^top\+=\d+ top$/);
  // Before they fly in they are only at opacity 0 (set by GSAP), never removed.
  expect(within(polaroidList()).getAllByRole("heading", { level: 3 })).toHaveLength(3);
});

test("each Polaroid shows its screenshot: real file, true size, a description of what is in it, cropped to fit the frame", () => {
  render(<StoryShell />);

  let total = 0;
  const items = within(polaroidList()).getAllByRole("listitem");
  storyProjects.forEach((project, index) => {
    const { src, alt, width, height } = project.image;
    // The file exists in public/ and the numbers in the content are its real size.
    expect(src).toMatch(/^\/story\/projects\/[a-z0-9-]+\.webp$/);
    const path = `public${src}`;
    expect(webpSize(path)).toEqual({ width, height });
    total += statSync(path).size;
    // The description is written from what the picture shows: no name, no placeholder.
    expect(alt.length).toBeGreaterThan(40);
    expect(alt).not.toContain(site.name);
    expect(alt).not.toContain("[[TODO");
    // The photo is in the DOM, inside its Polaroid, with that description.
    const photo = within(items[index]).getByRole("img", { name: alt }) as HTMLImageElement;
    expect(photo.getAttribute("src")).toBe(src);
    // Cut to fill the frame, never stretched; the picture is wide, the frame is tall.
    expect(photo.className).toContain("object-cover");
    expect(photo.className).toMatch(/object-(left|right|center)(\s|$)/);
    expect(photo.className).not.toMatch(/\[[^\]]*\]/); // no arbitrary values
    expect(width / height).toBeGreaterThanOrEqual(1.3);
    expect(width / height).toBeLessThanOrEqual(1.95);
    // The frame clips the picture and keeps its tall shape.
    expect(photo.parentElement!.className).toContain("overflow-hidden");
    expect(photo.parentElement!.className).toContain("aspect-3/4");
    // The title and the line stay as text under the picture.
    expect(within(items[index]).getByRole("heading", { level: 3 }).textContent).toBe(project.title);
    expect(within(items[index]).getByText(project.text)).toBeTruthy();
  });
  // The three files together stay under the budget the Owner set.
  expect(total).toBeLessThan(230 * 1024);
  // The three descriptions are different, and each names what it shows.
  expect(new Set(storyProjects.map((project) => project.image.alt)).size).toBe(3);
});

test("the Polaroid pictures are not forced to load early: lazy is enough, the stage is in view long before the zoom ends", () => {
  const source = readFileSync("components/story/LaptopScreen.tsx", "utf8");
  expect(source).not.toContain("priority");
  expect(source).not.toContain('loading="eager"');
  // They sit in the sticky stage, so they start loading when the scene comes
  // near; the screen only fades in at fadeStart of a 500vh track.
  expect(deskScreen.fadeStart).toBeGreaterThan(0);
});

test("every numbered spacing class in scene 1 exists in the theme (the theme has no p-3, w-20, -top-3, ...)", () => {
  // globals.css resets Tailwind's spacing, so a class like `p-3` or `w-20`
  // builds no CSS at all and does nothing, with no error.
  const css = readFileSync("app/globals.css", "utf8");
  const defined = new Set([...css.matchAll(/--spacing-(\d+):/g)].map((match) => match[1]));
  expect([...defined].sort()).toEqual(expect.arrayContaining(["0", "1", "2", "4", "8"]));
  for (const file of ["components/story/LaptopScreen.tsx", "components/story/SceneOne.tsx"]) {
    const source = readFileSync(file, "utf8");
    const used = [
      ...source.matchAll(/(?:^|[\s"'`:])-?(?:p|px|py|pt|pb|pl|pr|m|mt|mb|ml|mr|mx|my|gap|w|h|top|left|right|bottom|inset|inset-x|inset-y)-(\d+)(?=[\s"'`])/g),
    ].map((match) => match[1]);
    expect(used.length, file).toBeGreaterThan(5);
    for (const number of used) expect(defined.has(number), `${file}: spacing ${number}`).toBe(true);
  }
});

test("the tape on the chapter card sits half above the card, not on its text (-top-2, since the theme has no -top-3)", () => {
  render(<StoryShell />);

  const card = sceneOne().querySelector("h2")!.parentElement as HTMLElement;
  const tape = card.querySelector("[class*='bg-tape']") as HTMLElement;
  expect(tape.className.split(/\s+/)).toContain("-top-2");
  expect(tape.className).not.toContain("-top-3");
});

test("a Polaroid has no CSS transition on what GSAP controls (opacity, transform, rotate): no transition-all", () => {
  render(<StoryShell />);

  for (const item of within(polaroidList()).getAllByRole("listitem")) {
    const card = item.firstElementChild as HTMLElement;
    const classes = card.className.split(/\s+/);
    expect(classes).not.toContain("transition-all");
    expect(classes).not.toContain("transition");
    expect(classes.filter((name) => /^transition-(opacity|transform|colors)/.test(name))).toEqual([]);
    expect(classes).toContain("transition-lift");
  }
  // transition-lift covers `top` and the shadow, and nothing else.
  const css = readFileSync("app/globals.css", "utf8");
  const lift = css.match(/@utility transition-lift \{([^}]*)\}/)![1];
  expect(lift).toMatch(/transition-property:\s*top,\s*box-shadow;/);
  expect(lift).not.toMatch(/opacity|transform|rotate|translate|scale|\ball\b/);
});

test("the Polaroids start after the zoom is done: the scroll distance is a share of the track", () => {
  const trackHeight = 5000;
  const viewport = 1000;
  expect(polaroidsStartOffset(trackHeight, viewport)).toBe(
    Math.round(deskPolaroids.at * (trackHeight - viewport)),
  );
  expect(polaroidsStartOffset(500, 1000)).toBe(0); // a track shorter than the screen: no negative
  expect(deskPolaroids.at).toBeLessThan(1);
  expect(deskPolaroids.at).toBeGreaterThanOrEqual(deskZoom.zoomEnd);
});

test("a narrow screen stacks the Polaroids, does not move the screen, and only fades it in", () => {
  setReducedMotion(false, false);
  render(<StoryShell />);

  expect(polaroidList().className).toContain("flex-col");
  const screenBox = sceneOne().querySelector("[data-desk-screen]") as HTMLElement;
  expect(gsapMock.set.mock.calls.some((call) => call[0] === screenBox)).toBe(false);
  const tweens = scrolled("to").filter((call) => call[0] === screenBox);
  expect(tweens).toHaveLength(1);
  expect(tweens[0][1].opacity).toBe(1);
});

test("the screen box tokens match the numbers in motion.ts", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const width = css.match(/--spacing-laptop-w:\s*calc\(max\(100%, 100vh \* 3840 \/ 2143\) \* ([\d.]+)\)/);
  expect(width).toBeTruthy();
  expect(Number(width![1])).toBeCloseTo(deskScreenFinalWidth, 3);
  const aspect = css.match(/--aspect-laptop:\s*([\d.]+)/);
  expect(Number(aspect![1])).toBeCloseTo(deskScreenAspect, 3);
});

test("the Polaroids still fit on the screen, at 1280x720 and at a wider window", () => {
  // Screen size at full zoom for a stage, then three Polaroids side by side.
  const photoAspect = deskPhoto.width / deskPhoto.height;
  for (const [stageW, stageH] of [
    [1280, 720],
    [1802, 862],
    [1024, 768],
  ]) {
    const photoW = Math.max(stageW, stageH * photoAspect);
    const screenW = Math.min(stageW, photoW * deskScreenFinalWidth);
    const screenH = screenW / deskScreenAspect;
    const inner = screenW - 64; // md:p-8 on both sides
    const polaroidW = (inner - 2 * 24) / 3; // md:gap-6 twice
    const photoFrame = ((polaroidW - 16) * 4) / 3; // p-2 on both sides, aspect 3/4
    const text = 34 * 1.2 + 14 * 1.5 * 3 + 12; // title + up to 3 lines + gap
    const polaroidH = 16 + photoFrame + text;
    expect(polaroidH + 64, `${stageW}x${stageH}`).toBeLessThanOrEqual(screenH);
    expect(screenH).toBeLessThanOrEqual(stageH);
  }
});

test("the Polaroid text has side padding, and hovering lifts the card and darkens its shadow, with tokens only", () => {
  render(<StoryShell />);

  const items = within(polaroidList()).getAllByRole("listitem");
  for (const item of items) {
    const card = item.firstElementChild as HTMLElement;
    const text = within(item).getByRole("heading", { level: 3 }).parentElement as HTMLElement;
    expect(text.className).toContain("px-2");
    expect(card.className).toContain("hover:-top-1"); // `top`, not a transform: GSAP owns the transform
    expect(card.className).not.toMatch(/hover:-?translate/);
    expect(card.className).toContain("hover:shadow-paper-lifted");
    expect(card.className).toContain("transition-lift"); // top and shadow only
    // Not clickable in round 1: no pointer cursor.
    expect(card.className).not.toContain("cursor-pointer");
    // Reduced motion: no movement, only the shadow changes.
    expect(card.className).toContain("motion-reduce:hover:top-0");
    expect(card.className).not.toMatch(/\[[^\]]*\]/); // no arbitrary values
  }
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/--shadow-paper-lifted:/);
});

test("nothing on the stage blocks the hover on the Polaroids", () => {
  render(<StoryShell />);

  const screenBox = sceneOne().querySelector("[data-desk-screen]") as HTMLElement;
  // The screen takes the pointer; the layer round it, the vignette and the
  // chapter card's wrapper let it through.
  expect(screenBox.className).toContain("pointer-events-auto");
  expect(screenBox.parentElement!.className).toContain("pointer-events-none");
  expect(sceneOne().querySelector(".vignette")!.className).toContain("pointer-events-none");
  const cardWrapper = sceneOne().querySelector("h2")!.parentElement!.parentElement as HTMLElement;
  expect(cardWrapper.className).toContain("pointer-events-none");
  // Layers drawn after the screen (later in the DOM): the black and white part
  // (the dark layer, its vignette, the layer with the rooms, the subtitle), the
  // vignette and the card's wrapper. All let the pointer through; the rooms
  // layer gives it back only to the rooms and the back button.
  const stage = deskStage();
  const layers = Array.from(stage.children);
  const after = layers.slice(layers.indexOf(screenBox.parentElement!) + 1);
  expect(after).toHaveLength(6);
  for (const layer of after) expect(layer.className).toContain("pointer-events-none");
});

test("with reduced motion all three Polaroids are shown, still, on the screen over the desk", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  const items = within(polaroidList()).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  for (const project of storyProjects) {
    expect(within(sceneOne()).getByRole("heading", { level: 3, name: project.title })).toBeTruthy();
    // (The same line is also on the project's room, further down.)
    expect(within(polaroidList()).getByText(project.text)).toBeTruthy();
  }
  const screenBox = sceneOne().querySelector("[data-desk-screen]") as HTMLElement;
  expect(screenBox.className).not.toContain("opacity-0");
  expect(scrolled("to")).toHaveLength(0);
  expect(scrolled("from")).toHaveLength(0);
  // Scene 2 sets the angle of its handwriting with gsap.set even with reduced
  // motion (the sentences are tilted there too); nothing else is set.
  expect(
    gsapMock.set.mock.calls.filter(
      (call) => !Object.keys(call[1]).every((key) => key === "rotation" || key === "transformOrigin"),
    ),
  ).toHaveLength(0);
  // All three screenshots are there too, with their descriptions.
  for (const project of storyProjects) {
    expect(within(sceneOne()).getByRole("img", { name: project.image.alt })).toBeTruthy();
  }
  // The still desk behind the screen is decoration: no second image name.
  expect(within(sceneOne()).getAllByRole("img", { name: deskImageAlt })).toHaveLength(1);
});

test("leaving the page reverts what scene 1 made", () => {
  const { unmount } = render(<StoryShell />);
  gsapMock.revert.mockClear();

  unmount();

  expect(gsapMock.revert).toHaveBeenCalled();
});

test("scene 5 is the real Where I've been scene: its quote, three entry buttons, and a section with its own height", () => {
  render(<StoryShell />);

  const scene = document.getElementById("scene-5")!;
  expect(within(scene).getByRole("heading", { level: 2, name: chapters[5].name })).toBeTruthy();
  expect(within(scene).getByText("Everything moves so fast, you forget who you are.")).toBeTruthy();
  expect(within(scene).getAllByRole("list")[0].querySelectorAll("button")).toHaveLength(3);
  // A tall scene (like scene 1): not centred in one screen.
  expect(scene.className).not.toContain("min-h-screen");
});

test("scene 6 is the real Contact scene: a lamp button, a letter that waits (inert), and a section with its own height", () => {
  render(<StoryShell />);

  const scene = document.getElementById("scene-6")!;
  expect(within(scene).getByRole("button", { name: lampLabel })).toBeTruthy();
  expect(within(scene).getByRole("heading", { level: 2, name: chapters[6].name })).toBeTruthy();
  expect(scene.querySelector("[data-letter-wrap]")!.hasAttribute("inert")).toBe(true);
  expect(scene.className).not.toContain("min-h-screen");
});

// Round 1 follow-ups (found by eye at 1920x1080 and 820x1180, fixed from the numbers).
test("the Polaroids have a gap wider than their tilted corners, and a tall tablet keeps them clear of the chapter tabs", () => {
  render(<StoryShell />);
  const list = polaroidList();
  expect(list.className).toContain("md:gap-6"); // 24 px
  // A card about 300 px wide and 500 px tall turned 3 degrees: each side swings
  // out by about (height / 2) * sin(3 deg) + (width / 2) * (1 - cos(3 deg)). Two
  // neighbours (+3 and -2 degrees) need less than the gap.
  const swing = (degrees: number, width: number, height: number) =>
    (height / 2) * Math.sin((degrees * Math.PI) / 180) + (width / 2) * (1 - Math.cos((degrees * Math.PI) / 180));
  expect(swing(3, 300, 500) + swing(2, 300, 500)).toBeLessThan(24);
  // The tabs stick out 70 - 20 = 50 px (the current one); the side padding of the
  // screen on a portrait tablet is 64 px, so nothing is under them.
  expect(list.className).toContain("md:portrait:px-16");
  expect(70 - 20).toBeLessThan(64);
});
