// Real GSAP, React Strict Mode, fake timers: the round hint that shows after two
// minutes without any action.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StrictMode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import ScrollNudge from "@/components/story/ScrollNudge";
import { scrollNudge } from "@/components/story/motion";
import { scrollNudgeText } from "@/content/story";

const idleMs = scrollNudge.idleSeconds * 1000;

function mount(props: { enabled?: boolean; reducedMotion?: boolean } = {}) {
  const element = (p: typeof props) => (
    <StrictMode>
      <ScrollNudge enabled={p.enabled ?? true} reducedMotion={p.reducedMotion ?? false} />
    </StrictMode>
  );
  const view = render(element(props));
  return { ...view, setProps: (next: typeof props) => view.rerender(element(next)) };
}
const status = () => screen.getByRole("status");
const shown = () => status().querySelector(".sr-only")!.textContent === scrollNudgeText;
const box = () => document.querySelector("[data-scroll-nudge]") as HTMLElement;
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
});
afterEach(() => {
  cleanup();
  document.querySelectorAll("dialog").forEach((dialog) => dialog.remove());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("the text is the one in content/story.ts, has no colon, and the round arrow is an icon", () => {
  mount();
  expect(scrollNudgeText).toBe("Keep scrolling to follow the story");
  expect(scrollNudgeText).not.toContain(":");
  expect(box().querySelector("svg")).toBeTruthy();
});

test("shows at 120 seconds, not at 119", () => {
  mount();
  expect(scrollNudge.idleSeconds).toBe(120);
  wait(119_000);
  expect(shown()).toBe(false);
  wait(1000);
  expect(shown()).toBe(true);
  // It fades in and the arrow bobs (real GSAP tweens).
  expect(gsap.getTweensOf(box()).length).toBeGreaterThan(0);
  expect(gsap.getTweensOf(box().querySelector("svg")!.parentElement).length).toBeGreaterThan(0);
});

test("it is a polite status that does not take clicks or focus", () => {
  mount();
  expect(status().getAttribute("aria-live")).toBe("polite");
  expect(status().className).toContain("pointer-events-none");
  expect(status().querySelector("button, a, [tabindex]")).toBeNull();
  expect(status().className).toContain("fixed");
});

test.each(["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart"])(
  "a %s event hides it and starts the count again",
  (name) => {
    mount();
    wait(idleMs);
    expect(shown()).toBe(true);
    act(() => {
      window.dispatchEvent(new Event(name));
    });
    expect(shown()).toBe(false);
    wait(idleMs - 1000);
    expect(shown()).toBe(false);
    wait(1000);
    expect(shown()).toBe(true); // a new round
  },
);

test("an event before the end of the time resets the count", () => {
  mount();
  wait(100_000);
  act(() => {
    window.dispatchEvent(new Event("pointermove"));
  });
  wait(100_000);
  expect(shown()).toBe(false);
  wait(20_000);
  expect(shown()).toBe(true);
});

test("not shown while a dialog is open, shown after it closes and the time passes again", () => {
  mount();
  const dialog = document.createElement("dialog");
  dialog.setAttribute("open", "");
  document.body.appendChild(dialog);
  wait(idleMs);
  expect(shown()).toBe(false);
  dialog.removeAttribute("open");
  wait(idleMs);
  expect(shown()).toBe(true);
});

test("not shown at the end of the page", () => {
  mount();
  Object.defineProperty(window, "scrollY", { value: 4200, configurable: true });
  wait(idleMs * 2);
  expect(shown()).toBe(false);
});

test("not counted before the first scene is awake, counted after", () => {
  const view = mount({ enabled: false });
  wait(idleMs * 2);
  expect(shown()).toBe(false);
  view.setProps({ enabled: true });
  wait(idleMs - 1000);
  expect(shown()).toBe(false);
  wait(1000);
  expect(shown()).toBe(true);
});

test("a hidden tab stops the count and hides it; a visible tab starts it again", () => {
  mount();
  wait(100_000);
  act(() => setVisibility("hidden"));
  wait(idleMs * 3);
  expect(shown()).toBe(false);
  act(() => setVisibility("visible"));
  wait(idleMs - 1000);
  expect(shown()).toBe(false);
  wait(1000);
  expect(shown()).toBe(true);
});

test("cleanup removes the timer and every listener", () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const view = mount();
  const added = add.mock.calls.filter(([name]) => ["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart"].includes(String(name)));
  expect(added.length).toBeGreaterThanOrEqual(6);
  for (const call of added) expect((call[2] as AddEventListenerOptions).passive).toBe(true);
  view.unmount();
  const removed = remove.mock.calls.map(([name]) => name);
  for (const [name] of added) expect(removed).toContain(name);
  expect(vi.getTimerCount()).toBe(0);
  // After unmount an event does nothing and nothing is left to run.
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
  wait(idleMs * 2);
});

test("reduced motion: shown still, with no GSAP tween at all", () => {
  mount({ reducedMotion: true });
  expect(box().className).toContain("invisible");
  wait(idleMs);
  expect(shown()).toBe(true);
  expect(box().className).not.toContain("invisible");
  expect(gsap.getTweensOf(box())).toHaveLength(0);
  expect(gsap.getTweensOf(box().querySelector("svg")!.parentElement)).toHaveLength(0);
  expect(box().style.opacity).toBe("");
});
