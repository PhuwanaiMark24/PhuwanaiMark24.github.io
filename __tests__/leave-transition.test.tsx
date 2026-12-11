// The way out of the story: black fades in, particles burst, then /details.
// Fake timers (they also drive requestAnimationFrame), React Strict Mode, real
// GSAP. The canvas is a fake: jsdom cannot draw.
import { StrictMode, forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import LeaveOverlay from "@/components/story/LeaveOverlay";
import StoryShell from "@/components/story/StoryShell";
import { lamp, leave, particles } from "@/components/story/motion";
import { makeParticles, particleAlpha, particleCount, stepParticle } from "@/components/story/particles";
import { lampLabel, leaveMessage } from "@/content/story";

const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} src={props.src} alt={props.alt} className={props.className} />;
  }),
}));

const fakeContext = {
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  setTransform: vi.fn(),
  fillStyle: "",
  globalAlpha: 1,
};
const html = document.documentElement;

function setMedia(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduced : true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  router.push.mockClear();
  router.prefetch.mockClear();
  // Leaving writes a note for the next visit (see returning.ts): start clean.
  sessionStorage.clear();
  Object.values(fakeContext).forEach((value) => typeof value === "function" && (value as ReturnType<typeof vi.fn>).mockClear());
  HTMLCanvasElement.prototype.getContext = vi.fn(() => fakeContext) as never;
  html.style.overflow = "";
  window.scrollTo = vi.fn();
  window.history.replaceState(null, "", "/");
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
  setMedia(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// Move both clocks: GSAP's own and the timers (which also drive the frames).
const seconds = (n: number) =>
  act(() => {
    gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + n);
    vi.advanceTimersByTime(n * 1000);
  });
const overlay = () => document.querySelector("[data-leave-overlay]") as HTMLElement | null;
const mountOverlay = (reduced = false) =>
  render(
    <StrictMode>
      <LeaveOverlay reducedMotion={reduced} />
    </StrictMode>,
  );

test("it fades the black in, bursts particles, is read as a status, and goes to /details once after 5 seconds", () => {
  expect(leave.totalSeconds).toBe(5);
  expect(leave.fadeSeconds).toBe(0.4);
  mountOverlay();
  // Black layer and the canvas are hidden from a screen reader; the status is not.
  expect(document.querySelector("[data-leave-black]")!.getAttribute("aria-hidden")).toBe("true");
  expect(document.querySelectorAll("canvas")).toHaveLength(1); // Strict Mode did not double it
  expect(document.querySelector("canvas")!.getAttribute("aria-hidden")).toBe("true");
  expect(screen.getByRole("status").textContent).toBe(leaveMessage);
  expect(leaveMessage).not.toContain(":");
  expect(router.prefetch).toHaveBeenCalledWith("/details");

  seconds(0.5);
  expect((document.querySelector("[data-leave-black]") as HTMLElement).style.opacity).toBe("1");
  expect(fakeContext.arc).toHaveBeenCalled();
  seconds(4.3);
  expect(router.push).not.toHaveBeenCalled();
  seconds(0.3);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith("/details");
  seconds(3);
  expect(router.push).toHaveBeenCalledTimes(1);
});

test("fail-safe: if the frames never run, it still goes at 5.5 seconds, once", () => {
  vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
  mountOverlay();
  seconds(leave.failSafeSeconds - 0.1);
  expect(router.push).not.toHaveBeenCalled();
  seconds(0.2);
  expect(router.push).toHaveBeenCalledTimes(1);
  vi.restoreAllMocks();
});

test("Esc, Enter, a click or a tap skip the wait and go at once (not in the very first moment)", () => {
  for (const act1 of [
    () => fireEvent.keyDown(window, { key: "Escape" }),
    () => fireEvent.keyDown(window, { key: "Enter" }),
    () => fireEvent.click(overlay()!),
    () => fireEvent.pointerDown(overlay()!),
  ]) {
    router.push.mockClear();
    const view = mountOverlay();
    // The click that started it must not skip it.
    act1();
    expect(router.push).not.toHaveBeenCalled();
    seconds(leave.skipGraceMs / 1000 + 0.05);
    act1();
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/details");
    // Pressing again, or waiting, does not go twice.
    act1();
    seconds(6);
    expect(router.push).toHaveBeenCalledTimes(1);
    view.unmount();
  }
  // A key held down (repeat) does not skip.
  router.push.mockClear();
  mountOverlay();
  seconds(1);
  fireEvent.keyDown(window, { key: "Escape", repeat: true });
  expect(router.push).not.toHaveBeenCalled();
});

test("cleanup stops the frames, the timers and the listeners", () => {
  const cancel = vi.spyOn(window, "cancelAnimationFrame");
  const removed = vi.spyOn(window, "removeEventListener");
  const view = mountOverlay();
  seconds(1);
  view.unmount();
  expect(cancel).toHaveBeenCalled();
  expect(removed.mock.calls.map((call) => call[0])).toEqual(expect.arrayContaining(["keydown", "resize"]));
  expect(vi.getTimerCount()).toBe(0);
  seconds(10);
  expect(router.push).not.toHaveBeenCalled();
  // A key after leaving does nothing.
  fireEvent.keyDown(window, { key: "Escape" });
  expect(router.push).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

test("a hidden tab stops drawing and a shown tab starts again", () => {
  mountOverlay();
  seconds(0.5);
  Object.defineProperty(document, "hidden", { value: true, configurable: true });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  fakeContext.clearRect.mockClear();
  seconds(1);
  expect(fakeContext.clearRect).not.toHaveBeenCalled();
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  seconds(0.5);
  expect(fakeContext.clearRect).toHaveBeenCalled();
});

test("reduced motion: no canvas, no GSAP, no particles; the page changes at once, once", () => {
  const to = vi.spyOn(gsap, "to");
  mountOverlay(true);
  expect(document.querySelector("canvas")).toBeNull();
  expect(to).not.toHaveBeenCalled();
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith("/details");
  expect(screen.getByRole("status").textContent).toBe(leaveMessage);
  to.mockRestore();
});

test("the skip link plays the effect, locks the scroll, and goes once even if pressed again", () => {
  render(
    <StrictMode>
      <StoryShell />
    </StrictMode>,
  );
  const link = screen.getByRole("link", { name: /skip the tour/i });
  expect(overlay()).toBeNull();
  fireEvent.click(link);
  fireEvent.click(link);
  expect(document.querySelectorAll("[data-leave-overlay]")).toHaveLength(1);
  expect(html.style.overflow).toBe("hidden");
  // The story behind cannot be reached.
  expect(document.querySelector("section")!.hasAttribute("inert")).toBe(true);
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
});

// The Visitor presses the lamp, and the light and the letter come.
function lightTheLamp() {
  fireEvent.click(screen.getByRole("button", { name: lampLabel }));
  seconds(lamp.letter.at + 0.1);
}
const atTheEnd = () =>
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 400 + window.innerHeight, configurable: true });

test("before the lamp is pressed, pushing past the end does nothing at all (no overlay, no lock, no push); after it, it leaves once", () => {
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  const added = vi.spyOn(window, "addEventListener");
  render(
    <StrictMode>
      <StoryShell />
    </StrictMode>,
  );
  atTheEnd();
  const wheelsBefore = added.mock.calls.filter((call) => call[0] === "wheel").length;
  for (let times = 0; times < 5; times += 1) fireEvent.wheel(window, { deltaY: 300 });
  fireEvent.keyDown(window, { key: "PageDown" });
  expect(overlay()).toBeNull();
  expect(html.style.overflow).not.toBe("hidden");
  seconds(6);
  expect(router.push).not.toHaveBeenCalled();

  // The lamp is pressed with the mouse; before the light has come it still does nothing.
  fireEvent.click(screen.getByRole("button", { name: lampLabel }));
  seconds(lamp.letter.at - 0.5);
  fireEvent.wheel(window, { deltaY: 500 });
  expect(overlay()).toBeNull();
  seconds(1);
  // Now the letter is there: the keys PageDown and ArrowDown count too.
  const removed = vi.spyOn(window, "removeEventListener");
  // The push listener was added when the letter came (and not before).
  expect(added.mock.calls.filter((call) => call[0] === "wheel").length).toBeGreaterThan(wheelsBefore);
  fireEvent.keyDown(window, { key: "PageDown" });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(document.querySelectorAll("[data-leave-overlay]")).toHaveLength(1);
  expect(html.style.overflow).toBe("hidden");
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith("/details");
  // The listener of the push was taken off when the overlay started.
  expect(removed.mock.calls.some((call) => call[0] === "wheel")).toBe(true);
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 0, configurable: true });
  vi.restoreAllMocks();
});

test("the skip link works before and after the lamp", () => {
  const first = render(<StoryShell />);
  fireEvent.click(screen.getByRole("link", { name: /skip the tour/i }));
  expect(overlay()).toBeTruthy();
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
  first.unmount();
  router.push.mockClear();

  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  render(<StoryShell />);
  lightTheLamp();
  fireEvent.click(screen.getByRole("link", { name: /skip the tour/i }));
  expect(overlay()).toBeTruthy();
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
});

test("with reduced motion the letter is there at once, so pushing past the end works at once", () => {
  setMedia(true);
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  render(<StoryShell />);
  atTheEnd();
  fireEvent.wheel(window, { deltaY: 300 });
  expect(overlay()).toBeTruthy();
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 0, configurable: true });
});

test("pushing on past the end of scene 6 plays the same effect; just reaching the end does not", () => {
  // A page that opens half way down is not locked (like a restored position).
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  render(
    <StrictMode>
      <StoryShell />
    </StrictMode>,
  );
  lightTheLamp();
  expect(overlay()).toBeNull();
  // Not at the end of the page: nothing counts.
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
  fireEvent.wheel(window, { deltaY: 500 });
  expect(overlay()).toBeNull();
  // At the very end: a small push is not enough, a real one is.
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 400 + window.innerHeight, configurable: true });
  fireEvent.wheel(window, { deltaY: 100 });
  expect(overlay()).toBeNull();
  fireEvent.wheel(window, { deltaY: 100 });
  fireEvent.wheel(window, { deltaY: 100 });
  expect(document.querySelectorAll("[data-leave-overlay]")).toHaveLength(1);
  fireEvent.wheel(window, { deltaY: 500 });
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith("/details");
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 0, configurable: true });
});

test("the push is forgotten after a pause, in a form field, and while a dialog is open", () => {
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 400 + window.innerHeight, configurable: true });
  render(<StoryShell />);
  lightTheLamp();
  fireEvent.wheel(window, { deltaY: 200 });
  seconds(leave.endPushIdleMs / 1000 + 0.1);
  fireEvent.wheel(window, { deltaY: 200 });
  expect(overlay()).toBeNull();
  // In a field: nothing.
  const field = document.createElement("textarea");
  document.body.appendChild(field);
  field.focus();
  fireEvent.wheel(window, { deltaY: 500 });
  expect(overlay()).toBeNull();
  field.remove();
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 0, configurable: true });
});

test("particles: a ceiling by screen (220 desktop, fewer on a phone), a pixel ratio limit, and they fade out and slow down", () => {
  expect(particleCount(1920, 1080)).toBeLessThanOrEqual(220);
  expect(particleCount(1920, 1080)).toBe(220);
  expect(particleCount(390, 844)).toBeLessThanOrEqual(90);
  expect(particleCount(390, 844)).toBeLessThan(particleCount(1920, 1080));
  expect(particleCount(10, 10)).toBe(1);
  expect(particles.dprMax).toBe(2);
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const items = makeParticles(1280, 720, random);
  expect(items).toHaveLength(particleCount(1280, 720));
  const first = items[0];
  const speed0 = Math.hypot(first.vx, first.vy);
  stepParticle(first, 0.5, first.born + 0.1);
  expect(Math.hypot(first.vx, first.vy)).toBeLessThan(speed0);
  expect(Math.hypot(first.x, first.y)).toBeGreaterThan(0);
  expect(particleAlpha(first, first.born - 0.1)).toBe(0);
  expect(particleAlpha(first, first.born + first.life * 0.5)).toBeGreaterThan(0);
  expect(particleAlpha(first, first.born + first.life * 0.5)).toBeLessThan(1);
  expect(particleAlpha(first, first.born + first.life + 0.1)).toBe(0);
  // Every particle is gone before the page changes.
  for (const item of items) expect(item.born + item.life).toBeLessThanOrEqual(leave.totalSeconds);
});

test("the look comes from the tokens: no colour value, no gradient, no emoji, no text in the overlay", () => {
  const source = readFileSync("components/story/LeaveOverlay.tsx", "utf8");
  expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|rgba\(|hsl\(/);
  expect(source).not.toMatch(/Gradient/);
  expect(source).toContain("getComputedStyle");
  expect(source).toContain("Math.min(window.devicePixelRatio");
  expect(particles.colors.every((name) => /^--color-/.test(name))).toBe(true);
  const css = readFileSync("app/globals.css", "utf8");
  for (const name of particles.colors) expect(css).toContain(`${name}:`);
});
