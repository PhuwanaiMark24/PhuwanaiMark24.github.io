// Real GSAP (not mocked): scene 3 reads the stage's size inside functions that
// GSAP calls, also while it REVERTS the timeline in the effect's cleanup, when
// React has already set the refs to null. It must not throw there.
import { StrictMode, forwardRef, type Ref } from "react";
import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { gsap } from "gsap";
import SceneThree from "@/components/story/SceneThree";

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

window.matchMedia = vi.fn().mockReturnValue({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

test("leaving the page reverts the scene without throwing", () => {
  const view = render(<SceneThree reducedMotion={false} />);
  expect(() => view.unmount()).not.toThrow();
});

test("Strict Mode leaves no timeline behind", () => {
  const view = render(
    <StrictMode>
      <SceneThree reducedMotion={false} />
    </StrictMode>,
  );
  expect(document.querySelector("[data-shelf-stage]")).toBeTruthy();
  expect(() => view.unmount()).not.toThrow();
  expect(gsap.globalTimeline.getChildren(false, false, true)).toHaveLength(0);
});

test("switching to reduced motion and back cleans up without throwing", () => {
  const view = render(<SceneThree reducedMotion={false} />);
  expect(() => view.rerender(<SceneThree reducedMotion={true} />)).not.toThrow();
  expect(() => view.rerender(<SceneThree reducedMotion={false} />)).not.toThrow();
  expect(() => view.unmount()).not.toThrow();
});
