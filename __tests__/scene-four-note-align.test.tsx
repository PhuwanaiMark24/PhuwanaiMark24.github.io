// Scene 4: the note button must sit exactly on the yellow Post-it. They share
// one function for their box (`noteBox` in motion.ts), and neither uses a CSS
// translate (GSAP turns a CSS translate into pixels of the size it had at that
// moment, which went wrong when the photo's box was resized).
import { beforeAll, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { render } from "@testing-library/react";
import SceneFour from "@/components/story/SceneFour";
import { board, noteBox } from "@/components/story/motion";

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} src={props.src} alt={props.alt} className={props.className} />;
  }),
}));

beforeAll(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

const sheet = () => document.querySelector("[data-board-sheet]") as HTMLElement;
const button = () => document.querySelector("[data-note-button]") as HTMLElement;
const last = board.sheet.stops[board.sheet.stops.length - 1];
const boxKeys = ["left", "top", "width", "marginLeft", "marginTop"] as const;

test("with reduced motion the Post-it is in Done and the button has the very same box (position, size, centring)", () => {
  render(<SceneFour reducedMotion />);
  for (const key of boxKeys) {
    expect(button().style[key], key).not.toBe("");
    expect(button().style[key], key).toBe(sheet().style[key]);
  }
  expect(button().style.left).toBe(`${last.x}%`);
  expect(button().style.top).toBe(`${last.y}%`);
});

test("with motion the button has the box of the last stop, and the Post-it uses the same function for its stops", () => {
  render(<SceneFour reducedMotion={false} />);
  const expected = noteBox(last);
  for (const key of boxKeys) expect(button().style[key], key).toBe(expected[key]);
  // The Post-it starts at the first stop with the same width and centring.
  const first = noteBox(board.sheet.stops[0]);
  for (const key of boxKeys) expect(sheet().style[key], key).toBe(first[key]);
});

test("the centring is by margins of half the size (a share of the photo's width, like the width), not a CSS translate", () => {
  const box = noteBox(last);
  expect(box.width).toBe(`${board.sheet.size}%`);
  expect(box.marginLeft).toBe(`${-board.sheet.size / 2}%`);
  expect(box.marginTop).toBe(box.marginLeft);
  render(<SceneFour reducedMotion={false} />);
  for (const element of [sheet(), button()]) {
    expect(element.className).not.toMatch(/translate-/);
    expect(element.className).toContain("aspect-square");
  }
  // The same tilt on the ring as on the Post-it, so the ring lies on its edges.
  expect(sheet().className).toContain("tilt-left-sm");
  expect(button().querySelector("span.border-2")!.className).toContain("tilt-left-sm");
});
