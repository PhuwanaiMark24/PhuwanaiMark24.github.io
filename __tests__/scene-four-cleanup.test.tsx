// Real GSAP (not mocked): scene 4 reads the stage's size inside functions that
// GSAP calls. GSAP also calls them while it REVERTS the timeline, which happens
// in the effect's cleanup. React has already set the refs to null by then, so a
// function that reads `stageRef.current!` crashed with "Cannot read properties
// of null (reading 'clientWidth')": in dev (Strict Mode runs the cleanup right
// after the first effect) and when the Visitor leaves the page.
import { StrictMode } from "react";
import { expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { render } from "@testing-library/react";
import { gsap } from "gsap";
import SceneFour from "@/components/story/SceneFour";

// next/image needs a Next.js server. Here it is a plain <img>.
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

test("leaving the page reverts the scene without reading a stage that is gone", () => {
  const view = render(<SceneFour reducedMotion={false} />);
  expect(() => view.unmount()).not.toThrow();
});

test("Strict Mode (effects run, clean up, run again) does not throw", () => {
  const view = render(
    <StrictMode>
      <SceneFour reducedMotion={false} />
    </StrictMode>,
  );
  // The timeline of the second run is alive and the first one left nothing.
  expect(document.querySelector("[data-board-stage]")).toBeTruthy();
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test("switching to reduced motion and back cleans up without throwing", () => {
  const view = render(<SceneFour reducedMotion={false} />);
  expect(() => view.rerender(<SceneFour reducedMotion={true} />)).not.toThrow();
  expect(() => view.rerender(<SceneFour reducedMotion={false} />)).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
});
