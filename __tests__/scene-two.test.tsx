// Scene 2 ("I believe"): render the scene alone with GSAP mocked and check what
// a Visitor reads, what the scene asks GSAP to do, and the pan maths. Real
// scrolling, the sticky stage and the pictures are checked in a browser.
import { beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync, statSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import SceneTwo from "@/components/story/SceneTwo";
import {
  notebook,
  notebookBox,
  notebookClip,
  handwritingTilt,
  notebookCardRise,
  notebookHidden,
  notebookOrigin,
  notebookShift,
  notebookShiftFor,
  notebookShiftNarrow,
  notebookSpots,
  notebookZoom,
  notebookZoomEnd,
  notebookHold,
  notebookSteps,
  notebookWipe,
} from "@/components/story/motion";
import { beliefs } from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  registerPlugin: vi.fn(),
  set: vi.fn(),
  timeline: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    set: gsapMock.set,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { create: vi.fn() } }));

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; "aria-hidden"?: boolean | "true" },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        aria-hidden={props["aria-hidden"]}
        className={props.className}
      />
    );
  }),
}));

// jsdom has no matchMedia: the scene asks whether the screen is narrow.
window.matchMedia = vi.fn().mockReturnValue({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

type Step = { target: unknown; vars: Record<string, unknown>; at: number };
let steps: Step[] = [];
let settings: { scrollTrigger: Record<string, unknown> } | null = null;

beforeEach(() => {
  steps = [];
  settings = null;
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((config: { scrollTrigger: Record<string, unknown> }) => {
    settings = config;
    const recorder = {
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ target, vars, at });
        return recorder;
      },
      fromTo: (target: unknown, _from: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ target, vars, at });
        return recorder;
      },
    };
    return recorder;
  });
});

// Typed out on purpose: the test must fail if content/story.ts drifts from the
// Owner's words (docs/v2/v2-decisions-2026-12-08.md, round 2).
const owner = [
  "Anyone can build a website now. Thinking it through is different.",
  "The knowledge is free for everyone. Doing the work is what sets you apart.",
  'A website is your face. "Wow" is not enough. People should see how it works.',
  "Keep moving forward, and charge in.",
];

test("the four lines are the Owner's words, in order", () => {
  expect(beliefs.map((belief) => belief.text)).toEqual(owner);
});

test("each line is real sr-only text and its picture is hidden from a screen reader", () => {
  render(<SceneTwo reducedMotion={false} />);

  const lines = document.querySelectorAll("[data-hand-line]");
  expect(lines).toHaveLength(4);
  lines.forEach((line, index) => {
    const text = line.querySelector("p");
    expect(text?.className).toContain("sr-only");
    expect(text?.textContent).toBe(owner[index]);
    const image = line.querySelector("img");
    expect(image?.getAttribute("aria-hidden")).toBe("true");
    expect(image?.getAttribute("src")).toBe(`/story/handwriting/hand-lg-${index + 1}.webp`);
  });
});

test("the sound caption is not shown", () => {
  render(<SceneTwo reducedMotion={false} />);

  expect(screen.queryByText(/pen scratching/i)).toBeNull();
});

test("the chapter card has only the label and the name (no epigraph), and does not hold its own position", () => {
  render(<SceneTwo reducedMotion={false} />);

  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("I believe");
  expect(screen.getByText("CHAPTER 02")).toBeTruthy();
  // The first sentence is still there as sr-only text, but not as a card epigraph.
  const italic = screen
    .getAllByText(owner[0])
    .filter((element) => element.className.includes("italic"));
  expect(italic).toHaveLength(0);
  // Only the code counts: the comment above the component says the word.
  const code = readFileSync("components/story/ChapterCard.tsx", "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("//"))
    .join("\n");
  expect(code).not.toMatch(/\brelative\b/);
});

test("the steps fill the track up to the hold with no gap and no overlap, 1 -> 2 -> 3 -> 4", () => {
  const steps = notebookSteps(beliefs);
  // Three two-line sentences and one one-line sentence: 7 pieces of writing.
  expect(steps).toHaveLength(7);
  expect(steps.map((step) => step.sentence)).toEqual([0, 0, 1, 1, 2, 2, 3]);
  expect(steps[0].at).toBe(0);
  steps.forEach((step, index) => {
    expect(step.duration).toBeGreaterThan(0);
    if (index > 0) {
      expect(step.at).toBeCloseTo(steps[index - 1].at + steps[index - 1].duration, 10);
    }
  });
  const last = steps[steps.length - 1];
  // The rest of the track is the hold: nothing is written there.
  expect(last.at + last.duration).toBeCloseTo(1 - notebookHold, 10);
  expect(notebookHold).toBeGreaterThanOrEqual(0.1);
  expect(notebookHold).toBeLessThanOrEqual(0.15);
});

test("the clip-paths: hidden at the start, a line after a line, whole at the end", () => {
  expect(notebookClip(0, 0, 45)).toBe("polygon(0% 0%, 0% 0%, 0% 45%, 0% 45%, 0% 100%, 0% 100%)");
  expect(notebookWipe(0)).toBe("inset(0% 100% 0% 0%)");
  const steps = notebookSteps(beliefs);
  // Each sentence starts hidden and ends whole.
  expect(steps[0].from).toBe(notebookHidden(beliefs[0]));
  expect(steps[1].to).toBe(notebookClip(100, 100, 45));
  expect(steps[6].from).toBe(notebookWipe(0));
  expect(steps[6].to).toBe(notebookWipe(100));
  // The first line is wiped while the second is still hidden (second = 0).
  expect(steps[0].to).toBe(notebookClip(69.6, 0, 45));
  expect(steps[1].from).toBe(steps[0].to);
});

test("with motion: one scrubbed timeline that writes the steps in order", () => {
  render(<SceneTwo reducedMotion={false} />);

  expect(settings?.scrollTrigger.scrub).toBe(notebook.scrub);
  const writing = steps.filter((step) => typeof step.vars.clipPath === "string");
  const expected = notebookSteps(beliefs);
  expect(writing.map((step) => step.at)).toEqual(expected.map((step) => step.at));
  expect(writing.map((step) => step.vars.clipPath)).toEqual(expected.map((step) => step.to));
  // Every sentence starts hidden by an explicit `set`, not by CSS.
  const hidden = gsapMock.set.mock.calls
    .map((call) => call[1]?.clipPath)
    .filter((clip) => clip !== undefined);
  expect(hidden).toEqual(beliefs.map((belief) => notebookHidden(belief)));
  // The camera (1 -> a push-in) and the card (rises) run on the same timeline,
  // from 0 to 1, as `fromTo` (never `from`).
  const camera = steps.find((step) => "scale" in step.vars);
  const card = steps.find((step) => "y" in step.vars);
  expect(camera?.at).toBe(0);
  expect(camera?.vars.duration).toBe(1);
  expect(card?.at).toBe(0);
  expect(card?.vars.y).toBe(0);
  expect(gsapMock.set.mock.calls.some((call) => call[1]?.transformOrigin === `${notebookOrigin.x}% ${notebookOrigin.y}%`)).toBe(true);
});

test("the angle of each sentence is set once with gsap.set, with or without motion", () => {
  for (const reduced of [false, true]) {
    gsapMock.set.mockClear();
    const view = render(<SceneTwo reducedMotion={reduced} />);
    const turns = gsapMock.set.mock.calls
      .map((call) => call[1]?.rotation)
      .filter((turn) => turn !== undefined);
    expect(turns).toEqual(handwritingTilt.map((angle) => -angle));
    view.unmount();
  }
});

test("the numbers: tilt, shift, push-in, card rise", () => {
  expect(handwritingTilt).toEqual([15, 16, 20, 21]);
  expect(notebookShift).toEqual([0, 1.4, 5.6, 7]);
  expect(notebookZoomEnd).toBe(1.12);
  expect(notebookCardRise).toBeGreaterThanOrEqual(0.1);
  expect(notebookCardRise).toBeLessThanOrEqual(0.15);
  // The origin is inside the photo, so growing it never shows an edge.
  expect(notebookOrigin.x).toBeGreaterThan(0);
  expect(notebookOrigin.x).toBeLessThan(100);
  expect(notebookOrigin.y).toBeGreaterThan(0);
  expect(notebookOrigin.y).toBeLessThan(100);
});

test("the push-in is 1.12 where there is room, and keeps the writing on screen on a phone", () => {
  expect(notebookZoom({ width: 1920, height: 1080 }, beliefs)).toBe(notebookZoomEnd);
  expect(notebookZoom({ width: 1280, height: 650 }, beliefs)).toBe(notebookZoomEnd);
  for (const stage of [
    { width: 390, height: 844 },
    { width: 390, height: 667 },
    { width: 820, height: 1180 },
  ]) {
    const zoom = notebookZoom(stage, beliefs);
    expect(zoom).toBeGreaterThanOrEqual(1);
    expect(zoom).toBeLessThanOrEqual(notebookZoomEnd);
    // At that zoom the first sentence's left end is still on screen.
    const box = notebookBox(stage, notebook.focusX);
    const at = (percent: number) => box.left + (percent / 100) * box.width;
    const origin = at(notebookOrigin.x);
    const left = at(notebookSpots[0].left + notebookShift[0]);
    expect(origin + zoom * (left - origin)).toBeGreaterThanOrEqual(-1);
  }
});

test("with reduced motion: nothing is created, all four lines are in the page", () => {
  render(<SceneTwo reducedMotion={true} />);

  expect(gsapMock.timeline).not.toHaveBeenCalled();
  // Only the angles are set (no clip-path, no camera, no card).
  for (const call of gsapMock.set.mock.calls) {
    expect(Object.keys(call[1]).sort()).toEqual(["rotation", "transformOrigin"]);
  }
  expect(document.querySelectorAll("[data-hand-line]")).toHaveLength(4);
  expect(document.querySelector("[data-notebook-track]")?.className).not.toContain("believe-scroll");
});

test("the old hand-1..4 pictures are gone and the new ones are in the repo", () => {
  for (const [index, belief] of beliefs.entries()) {
    expect(statSync(`public${belief.src}`).size).toBeGreaterThan(0);
    expect(() => statSync(`public/story/handwriting/hand-${index + 1}.webp`)).toThrow();
  }
});

test("no transition on anything GSAP controls", () => {
  const source = readFileSync("components/story/SceneTwo.tsx", "utf8");
  const hand = readFileSync("components/story/HandwritingLine.tsx", "utf8");
  for (const code of [source, hand]) {
    expect(code).not.toMatch(/transition/);
  }
});

test("the photo's box covers the stage on a phone, with the left page in view", () => {
  const phone = { width: 390, height: 844 };
  const box = notebookBox(phone, notebook.focusX);
  expect(box.left).toBeLessThanOrEqual(0);
  expect(box.left + box.width).toBeGreaterThanOrEqual(phone.width);
  // All four pictures sit inside the screen's width, turned as they are.
  expect(notebookSpots).toHaveLength(4);
  for (const [index, spot] of notebookSpots.entries()) {
    const turn = (handwritingTilt[index] * Math.PI) / 180;
    const high = (spot.width * beliefs[index].height) / beliefs[index].width;
    const left = spot.left + notebookShiftFor(phone.width)[index];
    const first = box.left + ((left - (high / 2) * Math.sin(turn)) / 100) * box.width;
    const last =
      box.left + ((left + spot.width * Math.cos(turn) + (high / 2) * Math.sin(turn)) / 100) * box.width;
    expect(first).toBeGreaterThan(0);
    // The chapter tabs peek 32 px in from the right edge (--spacing-tab-w minus
    // --spacing-tab-hidden), so the writing must end before them; sentence 3
    // (the one that was moved less) has about a space (6 px) to spare. Sentence
    // 4 is below the lowest tab on a 844 px high screen, so it only has to stay
    // on the screen.
    if (index < 3) expect(last).toBeLessThanOrEqual(phone.width - 32 - (index === 2 ? 6 : 0));
    else expect(last).toBeLessThan(phone.width + 8);
  }
});

test("the shift: wide screens 0/20/80/100 px, a phone moves only sentence 3 less", () => {
  expect(notebookShiftFor(1280)).toEqual(notebookShift);
  expect(notebookShiftFor(481)).toEqual(notebookShift);
  expect(notebookShiftFor(480)).toEqual(notebookShiftNarrow);
  expect(notebookShiftFor(390)).toEqual(notebookShiftNarrow);
  expect(notebookShiftNarrow[0]).toBe(notebookShift[0]);
  expect(notebookShiftNarrow[1]).toBe(notebookShift[1]);
  expect(notebookShiftNarrow[2]).toBeLessThan(notebookShift[2]);
  expect(notebookShiftNarrow[3]).toBe(notebookShift[3]);
});

test("each two-line sentence has its split and line ends; the single line has none", () => {
  for (const belief of beliefs) {
    expect(belief.lineEnds.length).toBe(belief.split === null ? 1 : 2);
    for (const end of belief.lineEnds) expect(end).toBeLessThanOrEqual(100);
  }
  expect(beliefs[3].split).toBeNull();
});

test("no [[TODO placeholder in the scene's words", () => {
  for (const belief of beliefs) expect(belief.text).not.toContain("[[TODO");
});
