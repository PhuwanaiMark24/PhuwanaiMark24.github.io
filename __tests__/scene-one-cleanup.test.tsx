// Real GSAP (not mocked). Scene 1 gives GSAP functions that read the stage and
// the screen (the size the screen must grow to, the start and end of each
// scroll range). GSAP calls them again when it refreshes and while it REVERTS,
// which happens in the effect's cleanup, after React has set the refs to null.
// A function that reads `stageRef.current!` would crash there: in dev (Strict
// Mode runs the cleanup right after the first effect) and when the Visitor
// leaves the page. So the scene takes its elements into variables first.
import { StrictMode, forwardRef, type Ref } from "react";
import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SceneOne from "@/components/story/SceneOne";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={props.src} alt={props.alt} className={props.className} />
    );
  }),
}));

// jsdom has no matchMedia (ScrollTrigger asks for it when it registers).
window.matchMedia = vi.fn().mockReturnValue({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

const scene = () => <SceneOne reducedMotion={false} ownerName="Owner" />;

test("leaving the page reverts the scene without reading an element that is gone", () => {
  const view = render(scene());
  expect(() => ScrollTrigger.refresh()).not.toThrow(); // GSAP calls our functions again
  // The functions GSAP was given: the start and end of every scroll range and
  // the size the screen grows to.
  const given: (() => unknown)[] = [];
  for (const trigger of ScrollTrigger.getAll()) {
    for (const key of ["start", "end"] as const) {
      const value = trigger.vars[key];
      if (typeof value === "function") given.push(value as () => unknown);
    }
  }
  for (const tween of gsap.globalTimeline.getChildren(false, true, false)) {
    const value = (tween.vars as { scale?: unknown }).scale;
    if (typeof value === "function") given.push(value as () => unknown);
  }
  expect(given.length).toBeGreaterThan(10);
  expect(() => view.unmount()).not.toThrow();
  // React has now set every ref to null. GSAP may still call these (a refresh,
  // a revert): they must work from the elements they took at the start.
  for (const call of given) expect(call).not.toThrow();
  expect(() => ScrollTrigger.refresh()).not.toThrow();
});

test("Strict Mode (effects run, clean up, run again) does not throw and leaves nothing behind", () => {
  const view = render(<StrictMode>{scene()}</StrictMode>);
  expect(document.querySelector("[data-desk-stage]")).toBeTruthy();
  expect(() => ScrollTrigger.refresh()).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
  expect(ScrollTrigger.getAll()).toHaveLength(0);
});

test("the grayscale the scene wrote is taken off the picture layers when its effect is cleaned up", () => {
  const view = render(scene());
  const camera = document.querySelector("[data-desk-camera]")!.parentElement as HTMLElement;
  camera.style.filter = "grayscale(0.5)"; // as an update of the fade would leave it
  view.rerender(<SceneOne reducedMotion={true} ownerName="Owner" />); // the effect is cleaned up
  expect(camera.isConnected).toBe(true);
  expect(camera.style.filter).toBe("");
  view.unmount();
});

test("switching to reduced motion and back cleans up without throwing", () => {
  const view = render(scene());
  expect(() => view.rerender(<SceneOne reducedMotion={true} ownerName="Owner" />)).not.toThrow();
  expect(() => view.rerender(scene())).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
});
