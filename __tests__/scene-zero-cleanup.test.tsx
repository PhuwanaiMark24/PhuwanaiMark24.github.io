// Real GSAP (not mocked): leaving the page while the eyes are opening must
// clear the blur filter that GSAP put on the room image.
import { expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { render } from "@testing-library/react";
import SceneZero from "@/components/story/SceneZero";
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

test("leaving mid-way clears the blur filter on the room image", () => {
  // A wide screen, so the blur is used.
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });

  const { container, unmount } = render(
    <SceneZero reducedMotion={false} opened onOpen={vi.fn()} onRelease={vi.fn()} />,
  );
  const img = container.querySelector(`img[alt="${loaderImageAlt}"]`) as HTMLImageElement;

  // The effect started: the room is blurred right away.
  expect(img.style.filter).toContain("blur");

  unmount();
  // After unmount the element is detached, but GSAP must have reverted it.
  expect(img.style.filter).toBe("");
});
