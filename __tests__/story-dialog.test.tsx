// The game story dialog (tickets 21 and 27), rendered alone. GSAP is mocked so a
// timeline's callbacks can be called by hand; timers are fake. What the pictures
// look like, the curtain and the timing by eye are for the Owner to check.
import { act } from "react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import StoryDialog from "@/components/story/StoryDialog";
import { story, storyFramesToLoad } from "@/components/story/motion";
import { stainedFrames, stainedLabels, stainedQuote } from "@/content/story";

type Call = { target: unknown; vars: Record<string, unknown>; position?: string };
const gsapMock = vi.hoisted(() => ({ set: vi.fn(), to: vi.fn(), timeline: vi.fn(), registerPlugin: vi.fn() }));
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: vi.fn(), kill: vi.fn() };
    },
    set: gsapMock.set,
    to: gsapMock.to,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { create: vi.fn() } }));
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={ref} src={props.src} alt={props.alt} className={props.className} />;
  }),
}));

let timelines: { options: { onComplete?: () => void }; calls: Call[] }[] = [];
const preloaded: string[] = [];

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  class FakeImage {
    set src(value: string) {
      preloaded.push(value);
    }
  }
  vi.stubGlobal("Image", FakeImage);
  window.Image = FakeImage as unknown as typeof window.Image;
});

beforeEach(() => {
  vi.useFakeTimers();
  timelines = [];
  preloaded.length = 0;
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((options: { onComplete?: () => void } = {}) => {
    const timeline = { options, calls: [] as Call[] };
    timelines.push(timeline);
    const recorder = {
      to: (target: unknown, vars: Record<string, unknown>, position?: string) => {
        timeline.calls.push({ target, vars, position });
        return recorder;
      },
    };
    return recorder;
  });
});
afterEach(() => vi.useRealTimers());

function setup(extra: { open?: boolean; warm?: boolean; reducedMotion?: boolean } = {}) {
  const onClose = vi.fn();
  const view = render(
    <StoryDialog
      frames={stainedFrames}
      quote={stainedQuote}
      labels={stainedLabels}
      open={extra.open ?? true}
      warm={extra.warm ?? true}
      reducedMotion={extra.reducedMotion ?? false}
      onClose={onClose}
    />,
  );
  return { onClose, view };
}
const counter = () => document.querySelector("[data-story-counter]")?.textContent;
const seconds = (n: number) => act(() => void vi.advanceTimersByTime(n * 1000));
// Let the curtain "finish" (the opening timeline's onComplete).
const finishCurtain = () => act(() => timelines[0].options.onComplete?.());

test("the words are the Owner's quote, one string per line, and the labels have no colon or game name", () => {
  expect(stainedQuote).toEqual([
    "The story seems to have ended, and every wish has come true.",
    "But for me and my partner, it is only just beginning.",
  ]);
  const texts = [
    ...Object.values(stainedLabels).filter((value): value is string => typeof value === "string"),
    stainedLabels.show(0, 11),
    stainedLabels.scene(0, 11),
  ];
  for (const text of texts) {
    expect(text).not.toContain(":");
    expect(text).not.toMatch(/palworld/i);
  }
});

test("it is a native dialog that fills the screen, with no padding, on the darkest token", () => {
  setup();
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  expect(dialog.hasAttribute("open")).toBe(true);
  for (const name of ["fixed", "inset-0", "h-full", "w-full", "p-0", "bg-void"]) expect(dialog.className).toContain(name);
});

test("nothing is mounted while it is closed; open mounts the pictures in order, empty alt, the first ones only", () => {
  setup({ open: false });
  expect(document.querySelector("[data-story-root]")).toBeNull();
  expect(document.querySelectorAll("img")).toHaveLength(0);
});

test("the pictures: eleven, in story order, whole (object-contain), empty alt, and fetched a few ahead", () => {
  setup();
  expect(document.querySelectorAll("[data-story-frame]")).toHaveLength(11);
  let images = Array.from(document.querySelectorAll("img"));
  expect(images).toHaveLength(storyFramesToLoad({ warm: true, open: true, index: 0, count: 11 }));
  expect(images).toHaveLength(3);
  expect(images.map((image) => image.getAttribute("src"))).toEqual(stainedFrames.slice(0, 3).map((frame) => frame.src));
  for (const image of images) {
    expect(image.getAttribute("alt")).toBe("");
    expect(image.className).toContain("object-contain");
    expect(image.className).not.toContain("object-cover");
  }
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  images = Array.from(document.querySelectorAll("img"));
  expect(images).toHaveLength(4);
  // Going back never unmounts a picture.
  fireEvent.click(screen.getByRole("button", { name: "Previous picture" }));
  expect(document.querySelectorAll("img")).toHaveLength(4);
});

test("which pictures to load is a pure function: none before interest, two when warm, then the one shown and two ahead", () => {
  const f = (state: { warm: boolean; open: boolean; index: number }) => storyFramesToLoad({ ...state, count: 11 });
  expect(f({ warm: false, open: false, index: 0 })).toBe(0);
  expect(f({ warm: true, open: false, index: 0 })).toBe(2);
  expect(f({ warm: true, open: true, index: 0 })).toBe(3);
  expect(f({ warm: true, open: true, index: 4 })).toBe(7);
  expect(f({ warm: true, open: true, index: 9 })).toBe(11);
  expect(f({ warm: true, open: true, index: 10 })).toBe(11);
});

test("the first two pictures are fetched when interest is shown, none before", () => {
  const view = render(
    <StoryDialog frames={stainedFrames} quote={stainedQuote} labels={stainedLabels} open={false} warm={false} reducedMotion={false} onClose={vi.fn()} />,
  );
  expect(preloaded).toEqual([]);
  view.rerender(
    <StoryDialog frames={stainedFrames} quote={stainedQuote} labels={stainedLabels} open={false} warm reducedMotion={false} onClose={vi.fn()} />,
  );
  expect(preloaded).toEqual(stainedFrames.slice(0, 2).map((frame) => frame.src));
});

test("the opening: black fades in, then two curtain halves slide to the sides; the curtain stripes are tokens", () => {
  setup();
  const left = document.querySelector("[data-story-curtain='left']") as HTMLElement;
  const right = document.querySelector("[data-story-curtain='right']") as HTMLElement;
  expect(Boolean(left && right)).toBe(true);
  expect(gsapMock.set.mock.calls.some((call) => Array.isArray(call[0]) && call[0].includes(left) && call[1]?.xPercent === 0)).toBe(true);
  const [open] = timelines;
  const dialog = document.querySelector("dialog");
  expect(open.calls[0].target === dialog).toBe(true);
  expect(open.calls[0].vars).toMatchObject({ opacity: 1, duration: story.fadeInSeconds });
  expect(open.calls[1].target === left).toBe(true);
  expect(open.calls[1].vars).toMatchObject({ xPercent: -100, duration: story.curtain.seconds });
  expect(open.calls[2].target === right).toBe(true);
  expect(open.calls[2].vars).toMatchObject({ xPercent: 100, duration: story.curtain.seconds });
  expect(open.calls[2].position).toBe("<");
  expect(left.querySelectorAll("div")).toHaveLength(story.curtain.stripes);
  expect(left.innerHTML).toContain("bg-stamp");
  expect(left.innerHTML).not.toMatch(/gradient|\[[0-9#]/);
  // When the curtain is open it is gone from the page.
  finishCurtain();
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
});

test("autoplay: after the curtain each picture rests, then the next one comes; before the curtain nothing moves", () => {
  setup();
  expect(counter()).toBe("1 / 11");
  seconds(30);
  expect(counter()).toBe("1 / 11");
  finishCurtain();
  seconds(story.holdSeconds + story.crossSeconds - 0.1);
  expect(counter()).toBe("1 / 11");
  seconds(0.2);
  expect(counter()).toBe("2 / 11");
  seconds(story.holdSeconds + story.crossSeconds);
  expect(counter()).toBe("3 / 11");
});

test("pause stops it and play goes on; a press of next restarts the count from that picture", () => {
  setup();
  finishCurtain();
  const period = story.holdSeconds + story.crossSeconds;
  fireEvent.click(screen.getByRole("button", { name: "Pause the story" }));
  seconds(period * 3);
  expect(counter()).toBe("1 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Play the story" }));
  seconds(period + 0.1);
  expect(counter()).toBe("2 / 11");
  // 4 s into picture 2 the Visitor presses next: picture 3 gets its whole rest.
  seconds(4);
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  expect(counter()).toBe("3 / 11");
  seconds(period - 0.5);
  expect(counter()).toBe("3 / 11");
  seconds(1);
  expect(counter()).toBe("4 / 11");
  // A press while paused does not make it run again.
  fireEvent.click(screen.getByRole("button", { name: "Pause the story" }));
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  seconds(period * 2);
  expect(counter()).toBe("5 / 11");
});

test("previous, next, the dots, the counter, and the keys", () => {
  setup();
  expect((screen.getByRole("button", { name: "Previous picture" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Show picture 6 of 11" }));
  expect(counter()).toBe("6 / 11");
  expect(screen.getByRole("button", { name: "Show picture 6 of 11" }).getAttribute("aria-current")).toBe("true");
  expect(screen.getAllByRole("button", { name: /^Show picture / })).toHaveLength(11);
  const root = document.querySelector("[data-story-root]") as HTMLElement;
  fireEvent.keyDown(root, { key: "ArrowRight" });
  expect(counter()).toBe("7 / 11");
  fireEvent.keyDown(root, { key: "ArrowLeft" });
  fireEvent.keyDown(root, { key: "ArrowLeft" });
  expect(counter()).toBe("5 / 11");
  // Space pauses, and again plays (on the dialog itself, not on a button).
  fireEvent.keyDown(root, { key: " " });
  expect(screen.getByRole("button", { name: "Play the story" })).toBeTruthy();
  fireEvent.keyDown(root, { key: " " });
  expect(screen.getByRole("button", { name: "Pause the story" })).toBeTruthy();
});

test("a swipe left shows the next picture, a swipe right the previous one", () => {
  setup();
  const root = document.querySelector("[data-story-root]") as HTMLElement;
  fireEvent.pointerDown(root, { clientX: 300 });
  fireEvent.pointerUp(root, { clientX: 300 - story.swipePx });
  expect(counter()).toBe("2 / 11");
  fireEvent.pointerDown(root, { clientX: 100 });
  fireEvent.pointerUp(root, { clientX: 100 + story.swipePx });
  expect(counter()).toBe("1 / 11");
  fireEvent.pointerDown(root, { clientX: 100 });
  fireEvent.pointerUp(root, { clientX: 100 + story.swipePx - 1 });
  expect(counter()).toBe("1 / 11");
});

test("every control is at least 48 px (44 needed) and has a name", () => {
  setup();
  for (const name of ["Previous picture", "Pause the story", "Next picture", "Close the game story"]) {
    const button = screen.getByRole("button", { name });
    expect(button.className).toMatch(/h-12 w-12/);
    expect(button.className).toContain("focus-visible:outline-accent");
  }
  for (const dot of screen.getAllByRole("button", { name: /^Show picture / })) expect(dot.className).toContain("h-12 w-12");
});

test("the words: a list of the eleven descriptions and a polite announcement of the picture shown", () => {
  setup();
  const items = Array.from(document.querySelectorAll("[data-story-words] li")).map((item) => item.textContent);
  expect(items).toEqual(stainedFrames.map((frame) => frame.desc));
  const live = document.querySelector("[data-story-live]") as HTMLElement;
  expect(live.getAttribute("aria-live")).toBe("polite");
  expect(live.textContent).toBe(`Scene 1 of 11. ${stainedFrames[0].desc}`);
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  expect(live.textContent).toBe(`Scene 2 of 11. ${stainedFrames[1].desc}`);
});

test("the end: after picture 11 the quote comes on black, letter for letter, and the dialog closes itself", () => {
  const { onClose } = setup();
  finishCurtain();
  const period = story.holdSeconds + story.crossSeconds;
  for (let step = 0; step < 10; step += 1) seconds(period + 0.01); // one picture at a time: each one starts the next count
  expect(counter()).toBe("11 / 11");
  expect(document.querySelector("[data-story-line]")).toBeNull();
  seconds(period + 0.1);
  const lines = Array.from(document.querySelectorAll("[data-story-line]"));
  expect(lines.map((line) => line.textContent)).toEqual(stainedQuote);
  for (const line of lines) {
    expect(line.className).toContain("font-display");
    expect(line.className).toContain("text-paper");
  }
  // The play controls are gone; the close and back buttons are left.
  expect(screen.queryByRole("button", { name: "Next picture" })).toBeNull();
  expect(screen.getByRole("button", { name: "Back to the shelf" })).toBeTruthy();
  // The end timeline: picture to black, line 1, a pause, line 2, a rest, the dialog out, then close.
  const end = timelines[timelines.length - 1];
  expect(end.calls.map((call) => call.vars.duration)).toEqual([
    story.end.pictureFadeSeconds,
    story.end.lineSeconds,
    story.end.lineSeconds,
    story.end.outSeconds,
  ]);
  expect(end.calls[2].position).toBe(`>+${story.end.pauseSeconds}`);
  expect(end.calls[3].position).toBe(`>+${story.end.restSeconds}`);
  expect(end.calls[0].vars.autoAlpha).toBe(0);
  expect(end.calls[1].vars).toMatchObject({ autoAlpha: 1, y: 0 });
  expect(onClose).not.toHaveBeenCalled();
  act(() => end.options.onComplete?.());
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("closing early does not show the quote: a short fade, then closed", () => {
  const { onClose } = setup();
  finishCurtain();
  seconds(period() * 2);
  fireEvent.click(screen.getByRole("button", { name: "Close the game story" }));
  const fade = gsapMock.to.mock.calls.find((call) => call[1]?.duration === story.closeSeconds)!;
  expect(fade[1].opacity).toBe(0);
  expect(document.querySelector("[data-story-line]")).toBeNull();
  act(() => fade[1].onComplete());
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(document.querySelector("[data-story-line]")).toBeNull();
});
function period() {
  return story.holdSeconds + story.crossSeconds;
}

test("with reduced motion: no GSAP, no curtain, no autoplay, no pause button, instant moves, and the quote is still", () => {
  const { onClose } = setup({ reducedMotion: true });
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
  expect(screen.queryByRole("button", { name: "Pause the story" })).toBeNull();
  seconds(60);
  expect(counter()).toBe("1 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  expect(counter()).toBe("2 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Show picture 11 of 11" }));
  expect(counter()).toBe("11 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Next picture" }));
  const lines = Array.from(document.querySelectorAll("[data-story-line]")).map((line) => line.textContent);
  expect(lines).toEqual(stainedQuote);
  expect((document.querySelector("[data-story-pictures]") as HTMLElement).className).toContain("invisible");
  fireEvent.click(screen.getByRole("button", { name: "Back to the shelf" }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("the source keeps GSAP's rules: no gsap.from, no CSS transition except on the <img>, no arbitrary values", () => {
  const source = readFileSync("components/story/StoryDialog.tsx", "utf8");
  expect(source).not.toMatch(/gsap\.from\(|\.fromTo\(|gsap\.fromTo/);
  const lines = source.split("\n").filter((line) => line.includes("transition"));
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain("transition-opacity duration-base");
  expect(source).not.toMatch(/\[[0-9.]+(px|vh|rem|%)\]|-\[#|bg-gradient|linear-gradient/);
});
