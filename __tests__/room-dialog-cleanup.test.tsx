// Real GSAP: opening and closing the room dialog, in Strict Mode, never throws
// and leaves no tween behind.
import { StrictMode, forwardRef, type Ref } from "react";
import { beforeAll, expect, test, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { gsap } from "gsap";
import ProjectRooms from "@/components/story/ProjectRooms";
import { closeLabel } from "@/content/story";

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
window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

test("open, close and leave in Strict Mode with real GSAP", () => {
  const view = render(
    <StrictMode>
      <ProjectRooms open reducedMotion={false} onBack={() => {}} />
    </StrictMode>,
  );
  const card = document.querySelector("[data-room-card]:not(a)") as HTMLElement;
  expect(() => fireEvent.click(card)).not.toThrow();
  expect(document.querySelector("[data-room-dialog]")).toBeTruthy();
  expect(gsap.globalTimeline.getChildren(false, true, true).length).toBeGreaterThan(0);
  expect(() => fireEvent.click(document.querySelector(`dialog [aria-label="${closeLabel}"]`)!)).not.toThrow();
  fireEvent.click(card);
  expect(() => view.unmount()).not.toThrow(); // leaving with the dialog open
  expect(gsap.globalTimeline.getChildren(false, true, true)).toHaveLength(0);
});
