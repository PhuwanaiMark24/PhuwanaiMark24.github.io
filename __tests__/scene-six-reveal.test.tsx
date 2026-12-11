// Scene 6: the lit room grows out of the lamp as a circle (clip-path). Real
// GSAP in Strict Mode, with the GSAP clock moved by hand.
import { StrictMode, forwardRef, type Ref } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import SceneSix from "@/components/story/SceneSix";
import { lamp } from "@/components/story/motion";
import { lampLabel } from "@/content/story";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} src={props.src} alt={props.alt} className={props.className} />;
  }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  gsap.ticker.lagSmoothing(0);
});
afterEach(() => {
  vi.useRealTimers();
});

const run = (seconds: number) =>
  act(() => {
    gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + seconds);
    vi.advanceTimersByTime(seconds * 1000);
  });
const photo = () => document.querySelector("[data-lamp-photo]") as HTMLElement;

test("the reveal time is in motion.ts, between 1.2 and 1.6 seconds, and the circle starts at the lamp", () => {
  expect(lamp.reveal.seconds).toBeGreaterThanOrEqual(1.2);
  expect(lamp.reveal.seconds).toBeLessThanOrEqual(1.6);
});

test("pressing the lamp grows a circle from the lamp once, and nothing is left on the photo when it ends (Strict Mode)", () => {
  const toSpy = vi.spyOn(gsap, "to");
  render(
    <StrictMode>
      <SceneSix reducedMotion={false} />
    </StrictMode>,
  );
  expect(photo().style.clipPath).toBe("");
  fireEvent.click(screen.getByRole("button", { name: lampLabel }));
  const at = `${lamp.center.x}% ${lamp.center.y}%`;
  expect(photo().style.clipPath).toContain("circle(0%");
  expect(photo().style.clipPath).toContain(at);

  run(lamp.reveal.seconds / 2);
  const middle = photo().style.clipPath;
  expect(middle).toContain("circle(");
  expect(middle).not.toContain("circle(0%");
  expect(middle).not.toContain("circle(150%");

  run(lamp.reveal.seconds / 2 + 0.1);
  expect(photo().style.clipPath).toBe("");
  expect(photo().style.opacity).toBe("1");
  // The reveal ran once (the lamp button was pressed once; Strict Mode's second
  // effect run reverted the first).
  const reveals = toSpy.mock.calls.filter(
    (call) => call[0] === photo() && (call[1] as gsap.TweenVars).clipPath !== undefined,
  );
  expect(reveals).toHaveLength(1);
  // The lamp cannot be pressed again, and the letter can be reached afterwards.
  expect(document.querySelector("[data-lamp-wrap]")!.hasAttribute("inert")).toBe(true);
  run(lamp.letter.at + 0.1);
  expect(document.querySelector("[data-letter-wrap]")!.hasAttribute("inert")).toBe(false);
  toSpy.mockRestore();
});

test("leaving in the middle of the reveal reverts the circle (no clip-path left)", () => {
  const view = render(
    <StrictMode>
      <SceneSix reducedMotion={false} />
    </StrictMode>,
  );
  fireEvent.click(screen.getByRole("button", { name: lampLabel }));
  run(lamp.reveal.seconds / 3);
  const element = photo();
  expect(element.style.clipPath).not.toBe("");
  view.unmount();
  expect(element.style.clipPath).toBe("");
  expect(gsap.getTweensOf(element)).toHaveLength(0);
});

test("with reduced motion the room is lit at once: no circle, no tween", () => {
  const toSpy = vi.spyOn(gsap, "to");
  render(<SceneSix reducedMotion />);
  expect(photo().style.clipPath).toBe("");
  expect(photo().className).not.toContain("opacity-0");
  expect(screen.queryByRole("button", { name: lampLabel })).toBeNull();
  expect(toSpy).not.toHaveBeenCalled();
  toSpy.mockRestore();
});
