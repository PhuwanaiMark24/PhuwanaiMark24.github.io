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
  deskEntrance,
  deskLayout,
  doorRightJamb,
  lightAt,
  swingAt,
  eyes,
  eyesBlurPx,
  lidTravelFull,
  wakeStart,
} from "@/components/story/motion";
import { chapters } from "@/components/story/chapters";
import {
  comingSoon,
  loaderImageAlt,
  chapterLabel,
  comeCloserHint,
  deskImageAlt,
  doorCaption,
  doorImageAlt,
  loaderQuote,
  openDoorLabel,
  stillCards,
} from "@/content/story";

// vi.hoisted makes these fakes available inside vi.mock, which runs first.
const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  create: vi.fn(),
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

test("chapters 02, 03 and 04 each show a still card: name, quote and coming soon", () => {
  render(<StoryShell />);

  expect(stillCards.map((card) => card.id)).toEqual([
    "scene-2",
    "scene-3",
    "scene-4",
  ]);
  for (const card of stillCards) {
    const scene = document.getElementById(card.id) as HTMLElement;
    // The card name is the chapter name, so the tab and the card agree.
    const chapter = chapters.find((item) => item.id === card.id);
    expect(card.title).toBe(chapter?.name);
    expect(
      within(scene).getByRole("heading", { level: 2 }).textContent,
    ).toBe(card.title);
    expect(within(scene).getByText(card.quote)).toBeTruthy();
    expect(within(scene).getByText(comingSoon)).toBeTruthy();
  }
});

test("the still cards hold no placeholder and no text from the Owner's TODO list", () => {
  render(<StoryShell />);

  const text = document.body.textContent ?? "";
  expect(text).not.toContain("[[TODO");
});

test("a skip the tour link leads to /skip", () => {
  render(<StoryShell />);

  const link = screen.getByRole("link", { name: /skip the tour/i });
  expect(link.getAttribute("href")).toBe("/skip");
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

  // Leaving the story (to /skip, /privacy ...) gives the old setting back.
  unmount();
  expect(history.scrollRestoration).toBe("auto");
});

test("the skip link is a next/link to /skip", () => {
  render(<StoryShell />);

  expect(screen.getByRole("link", { name: /skip the tour/i }).getAttribute("href")).toBe("/skip");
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

  const blur = wakeSteps.find((step) => step.vars.filter !== undefined)!;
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
  const blur = wakeSteps.find((step) => step.vars.filter !== undefined)!;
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
  for (const name of ["w-full", "min-h-full", "aspect-door", "top-1/2", "-translate-y-1/2"]) {
    expect(box.className).toContain(name);
  }
});

test("while the door swings, the shrinking free edge of the photo still covers the screen top and bottom", () => {
  // The numbers come from the real files: the photo's shape and the perspective.
  const css = readFileSync("app/globals.css", "utf8");
  const perspective = Number(/--perspective-door:\s*(\d+)px/.exec(css)![1]);
  const [aspectW, aspectH] = /--aspect-door:\s*(\d+)\s*\/\s*(\d+)/.exec(css)!.slice(1).map(Number);

  for (const [width, height] of [[1920, 1080], [1280, 720], [2560, 1440], [1440, 900]]) {
    const boxHeight = Math.max(height, (width * aspectH) / aspectW);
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
  expect(frame.style.clipPath).toContain(`${doorPhoto.doorLeft}% 0`);
  expect(frame.style.clipPath).toContain(`${doorPhoto.hingeAt}% 100%`);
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

test("with reduced motion there is no subtitle (no door to hear), no eyelids and no blur", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(screen.queryByText(doorCaption)).toBeNull();
  expect(eyelids()).toHaveLength(0);
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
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

  const camera = scrolled("to").find((call) => call[1].scale !== undefined)!;
  expect(camera[0]).toBe(sceneOne().querySelector("[data-desk-camera]"));
  expect(camera[1].scale).toBe(deskCamera.scale);
  expect(camera[1].transformOrigin).toBe(`${deskCamera.originX}% ${deskCamera.originY}%`);
  const trigger = camera[1].scrollTrigger;
  expect(trigger.trigger === deskTrack()).toBe(true); // (not toEqual: it would walk the whole page)
  expect(trigger.start).toBe("top top");
  expect(trigger.end).toBe("bottom bottom");
  expect(trigger.scrub).toBe(deskCamera.scrub);
});

test("the entrance plays once: the card falls, then the tape, then the hint and the arrow", () => {
  render(<StoryShell />);

  const entrance = scrolled("from");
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
});

test("the zoom is 1.8, with the hint and the arrow fading out before the zoom pushes them off the screen", () => {
  render(<StoryShell />);

  expect(deskCamera.scale).toBe(1.8);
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

  // Where things are on the screen (% of the screen) when the fade is done.
  const zoomed = (x: number, origin: number, progress: number) =>
    origin + (1 + (deskCamera.scale - 1) * progress) * (x - origin);
  const at = deskCamera.hintFadeEnd;
  // The hint's left edge is still on the screen...
  expect(zoomed(deskLayout.hint.left, deskCamera.originX, at)).toBeGreaterThanOrEqual(0);
  // ...and the arrow is wholly on the screen (left, right and bottom ends).
  const arrowRight = deskLayout.arrow.left + deskLayout.arrow.width;
  const arrowHeight = (deskLayout.arrow.width * 1280 * (98 / 238)) / 720;
  expect(zoomed(deskLayout.arrow.left, deskCamera.originX, at)).toBeGreaterThanOrEqual(0);
  expect(zoomed(arrowRight, deskCamera.originX, at)).toBeLessThanOrEqual(100);
  expect(zoomed(deskLayout.arrow.top + arrowHeight, deskCamera.originY, at)).toBeLessThanOrEqual(100);
  // At full zoom the hint would be off the screen: that is why it fades.
  expect(zoomed(deskLayout.hint.left, deskCamera.originX, 1)).toBeLessThan(0);
});

test("the desk photo is within the size budget and is loaded eagerly, without priority", () => {
  expect(statSync("public/story/rooms/room-desk-3840.webp").size).toBeLessThanOrEqual(300 * 1024);
  const source = readFileSync("components/story/SceneOne.tsx", "utf8");
  expect(source).toContain('loading="eager"');
  expect(source).not.toContain("priority");
});

test("the scene is 300vh tall with a sticky stage, and no parent clips it (sticky would stop working)", () => {
  render(<StoryShell />);

  expect(deskTrack().className).toContain("h-desk-scroll");
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--spacing-desk-scroll:\s*300vh/);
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

test("leaving the page reverts what scene 1 made", () => {
  const { unmount } = render(<StoryShell />);
  gsapMock.revert.mockClear();

  unmount();

  expect(gsapMock.revert).toHaveBeenCalled();
});
