// Real GSAP, React Strict Mode, fake timers: the page cannot scroll until the
// wake-up of scene 0 has ended (or a fail-safe says so).
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StrictMode, forwardRef, type Ref } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import StoryShell from "@/components/story/StoryShell";
import {
  scrollLockFailSafeSeconds,
  wakeTotalSeconds,
} from "@/components/story/motion";
import { loaderImageAlt, openDoorLabel } from "@/content/story";

// The way out of the story uses the router (it is only used when it plays).
vi.mock("next/navigation", () => {
  const router = { push: vi.fn(), prefetch: vi.fn() };
  return { useRouter: () => router };
});

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; onLoad?: () => void; onError?: () => void },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={props.src} alt={props.alt} className={props.className} onLoad={props.onLoad} onError={props.onError} />
    );
  }),
}));

const html = document.documentElement;
const locked = () => html.style.overflow === "hidden";

function setup(reduced = false) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}
function mount() {
  return render(
    <StrictMode>
      <StoryShell />
    </StrictMode>,
  );
}
function openTheDoor() {
  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  fireEvent.click(screen.getByRole("button", { name: openDoorLabel }));
}
// The wake-up is the one timeline as long as the whole sequence.
function findWakeUp() {
  return gsap.globalTimeline
    .getChildren(false, false, true)
    .find((timeline) => Math.abs(timeline.duration() - wakeTotalSeconds) < 0.001);
}

beforeEach(() => {
  vi.useFakeTimers();
  html.style.overflow = "";
  window.scrollTo = vi.fn();
  window.history.replaceState(null, "", "/");
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  setup();
});
afterEach(() => {
  cleanup();
  gsap.globalTimeline.resume();
  vi.useRealTimers();
});

test("locked at the start and while the wake-up plays, unlocked when it ends", () => {
  mount();
  expect(locked()).toBe(true);
  openTheDoor();
  // The door is open and the eyelids are moving: still locked.
  expect(locked()).toBe(true);
  const wakeUp = findWakeUp();
  expect(wakeUp).toBeTruthy();

  act(() => {
    wakeUp!.progress(1, false);
  });
  expect(locked()).toBe(false);
  // Unlocked stays unlocked, whatever happens next.
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(locked()).toBe(false);
});

test("the fail-safe unlocks if the timeline does not run, and not before", () => {
  mount();
  openTheDoor();
  gsap.globalTimeline.pause(); // the wake-up cannot move
  act(() => {
    vi.advanceTimersByTime((wakeTotalSeconds + scrollLockFailSafeSeconds) * 1000 - 1);
  });
  expect(locked()).toBe(true);
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(locked()).toBe(false);
});

test("reduced motion never locks", () => {
  setup(true);
  mount();
  expect(locked()).toBe(false);
});

test("a page that opens half way down (scrollY > 0, or a hash) is not locked", () => {
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  mount();
  expect(locked()).toBe(false);
  // The chapter tabs show up at once, like after a wake-up.
  expect(screen.getByRole("navigation", { name: "Chapters" })).toBeTruthy();
  cleanup();

  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  window.history.replaceState(null, "", "/#scene-3");
  mount();
  expect(locked()).toBe(false);
});

test("pressing the skip link ends the door lock, and the way out locks the page while it plays", () => {
  const view = mount();
  expect(locked()).toBe(true);
  fireEvent.click(screen.getByRole("link", { name: /skip the tour/i }));
  // The door lock is released; the leaving effect holds the one lock (not two
  // that undo each other) until the page goes away.
  expect(document.querySelector("[data-leave-overlay]")).toBeTruthy();
  expect(locked()).toBe(true);
  view.unmount();
  expect(html.style.overflow).toBe("");
});

test("unmount removes the lock, also in the middle of the wake-up", () => {
  const view = mount();
  openTheDoor();
  expect(locked()).toBe(true);
  view.unmount();
  expect(html.style.overflow).toBe("");
  // The fail-safe timer was cleared: nothing runs later.
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(html.style.overflow).toBe("");
});

test("open, close, open again never leaves the lock stuck", () => {
  for (let round = 0; round < 3; round++) {
    const view = mount();
    expect(locked()).toBe(true);
    view.unmount();
    expect(html.style.overflow).toBe("");
  }
  // And a lock that ended does not come back by itself in Strict Mode.
  mount();
  openTheDoor();
  act(() => {
    findWakeUp()!.progress(1, false);
  });
  expect(locked()).toBe(false);
});
