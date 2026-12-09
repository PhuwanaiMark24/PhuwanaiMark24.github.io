// Real GSAP (not mocked): the wake-up must leave nothing behind, both when it
// ends and when the Visitor leaves in the middle of it.
import { expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { act, render } from "@testing-library/react";
import { gsap } from "gsap";
import SceneZero from "@/components/story/SceneZero";
import { eyes, wakeStart } from "@/components/story/motion";
import { loaderImageAlt } from "@/content/story";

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

function startWakeUp() {
  // A wide screen.
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  const view = render(
    <SceneZero
      reducedMotion={false}
      opened
      onOpen={vi.fn()}
      onRelease={vi.fn()}
      onWakeEnd={vi.fn()}
    />,
  );
  const img = view.container.querySelector(
    `img[alt="${loaderImageAlt}"]`,
  ) as HTMLImageElement;
  return { ...view, img };
}

// The wake-up is the GSAP timeline that lasts as long as the whole sequence.
function findWakeUp() {
  const total = wakeStart + eyes.full.at + eyes.full.duration;
  return gsap.globalTimeline
    .getChildren(false, false, true)
    .find((timeline) => Math.abs(timeline.duration() - total) < 0.001);
}

test("while the wake-up plays, the room is blurry and the eyelids are on the page", () => {
  const { img, container, unmount } = startWakeUp();

  expect(img.style.filter).toContain("blur");
  expect(container.querySelectorAll("[data-eyelid]")).toHaveLength(2);
  expect(container.querySelector("[data-door-light]")).toBeTruthy();
  expect(container.querySelector("[data-door]")).toBeTruthy();
  expect(findWakeUp()).toBeTruthy();
  unmount();
});

test("when the wake-up ends, the filter is cleared and the eyelids are removed", () => {
  const { img, container, unmount } = startWakeUp();
  const wakeUp = findWakeUp()!;

  // Jump to the end and fire its onComplete.
  act(() => {
    wakeUp.progress(1, false);
  });

  expect(img.style.filter).toBe("");
  expect(img.style.getPropertyValue("will-change")).toBe("");
  expect(container.querySelectorAll("[data-eyelid]")).toHaveLength(0);
  expect(container.querySelector("[data-door-light]")).toBeNull();
  expect(container.querySelector("[data-door]")).toBeNull();
  unmount();
});

test("leaving in the middle clears the filter and stops the wake-up", () => {
  const { img, unmount } = startWakeUp();
  const wakeUp = findWakeUp()!;
  act(() => {
    wakeUp.progress(0.5, true);
  });
  expect(img.style.filter).toContain("blur");

  unmount();

  expect(img.style.filter).toBe("");
  expect(img.style.getPropertyValue("will-change")).toBe("");
  // GSAP no longer runs it.
  expect(wakeUp.isActive()).toBe(false);
});
