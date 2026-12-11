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

const counter = () => document.querySelector("[data-story-counter]")?.textContent;
const seconds = (n: number) => act(() => void vi.advanceTimersByTime(n * 1000));
// Let the curtain "finish" (the opening timeline's onComplete).
const finishCurtain = () => act(() => timelines[0].options.onComplete?.());
// Let the newest caption finish its fade in (its tween's onComplete).
const finishCaption = () => {
  const calls = gsapMock.to.mock.calls.filter((call) => call[1]?.delay === story.caption.delaySeconds);
  act(() => calls[calls.length - 1][1].onComplete());
};
const stage = () => document.querySelector("[data-story-advance]") as HTMLButtonElement;
// A press that is not "right after" the one before (the debounce).
const press = (target: Element = stage()) => {
  seconds(story.clickDebounceMs / 1000 + 0.05);
  fireEvent.click(target);
};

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

test("the words are the Owner's quote and captions, and no label, caption or description has a colon or a game name", () => {
  expect(stainedQuote).toEqual([
    "The story seems to have ended, and every wish has come true.",
    "But for me and my partner, it is only just beginning.",
  ]);
  expect(stainedFrames.map((frame) => frame.caption)).toEqual([
    "At dawn, I stood at the foot of a mountain that looked far too tall.",
    "At noon, up on the rock, I met a dragon, and we chose to go on together.",
    "By sunset, we were flying low over the sea, side by side.",
    "Night came and the sea went dark. We kept flying under the stars.",
    "A new morning, bright and hot. A far city lay below us, and it felt like hope.",
    "We landed in a river, drank together, and rested in the cool shade of the forest.",
    "At sunset the desert burned, and a sandstorm was always ready to strike. We kept going.",
    "Night again, a snowstorm, and creatures hiding in the dark. We stayed close and fought through.",
    "Then a mountain so high that the snow never stopped. The cold was brutal, and still we did not stop.",
    "At the very top, above the clouds, we finally rested and watched the aurora.",
    "Shooting stars crossed the sky, and a great comet with them. We made a wish, together.",
  ]);
  const texts = [
    ...Object.values(stainedLabels).filter((value): value is string => typeof value === "string"),
    stainedLabels.show(0, 11),
    stainedLabels.scene(0, 11),
    ...stainedFrames.flatMap((frame) => [frame.caption, frame.desc]),
  ];
  for (const text of texts) {
    expect(text).not.toContain(":");
    expect(text).not.toMatch(new RegExp(["pal", "world"].join(""), "i"));
  }
});

test("it is a native dialog that fills the screen, with no padding, on the darkest token", () => {
  setup();
  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  expect(dialog.hasAttribute("open")).toBe(true);
  for (const name of ["fixed", "inset-0", "h-full", "w-full", "p-0", "bg-void"]) expect(dialog.className).toContain(name);
});

test("nothing is mounted while it is closed", () => {
  setup({ open: false });
  expect(document.querySelector("[data-story-root]")).toBeNull();
  expect(document.querySelectorAll("img")).toHaveLength(0);
});

test("the pictures: eleven, in story order, whole (object-contain), empty alt, and fetched a few ahead", () => {
  setup();
  expect(document.querySelectorAll("[data-story-frame]")).toHaveLength(11);
  const images = Array.from(document.querySelectorAll("img"));
  expect(images).toHaveLength(storyFramesToLoad({ warm: true, open: true, index: 0, count: 11 }));
  expect(images.map((image) => image.getAttribute("src"))).toEqual(stainedFrames.slice(0, 3).map((frame) => frame.src));
  for (const image of images) {
    expect(image.getAttribute("alt")).toBe("");
    expect(image.className).toContain("object-contain");
    expect(image.className).not.toContain("object-cover");
  }
  finishCurtain();
  press();
  expect(document.querySelectorAll("img")).toHaveLength(4);
  fireEvent.click(screen.getByRole("button", { name: "Show picture 1 of 11" }));
  expect(document.querySelectorAll("img")).toHaveLength(4); // going back never unmounts one
});

test("which pictures to load is a pure function: none before interest, two when warm, then the one shown and two ahead", () => {
  const f = (state: { warm: boolean; open: boolean; index: number }) => storyFramesToLoad({ ...state, count: 11 });
  expect(f({ warm: false, open: false, index: 0 })).toBe(0);
  expect(f({ warm: true, open: false, index: 0 })).toBe(2);
  expect(f({ warm: true, open: true, index: 0 })).toBe(3);
  expect(f({ warm: true, open: true, index: 4 })).toBe(7);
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

test("the opening: black fades in, then two curtain halves slide to the sides; stripes are tokens, no gradient", () => {
  setup();
  const left = document.querySelector("[data-story-curtain='left']") as HTMLElement;
  const right = document.querySelector("[data-story-curtain='right']") as HTMLElement;
  expect(Boolean(left && right)).toBe(true);
  const [open] = timelines;
  expect(open.calls[0].target === document.querySelector("dialog")).toBe(true);
  expect(open.calls[0].vars).toMatchObject({ opacity: 1, duration: story.fadeInSeconds });
  expect(open.calls[1].target === left).toBe(true);
  expect(open.calls[1].vars).toMatchObject({ xPercent: -100, duration: story.curtain.seconds });
  expect(open.calls[2].target === right).toBe(true);
  expect(open.calls[2].vars).toMatchObject({ xPercent: 100, duration: story.curtain.seconds });
  expect(open.calls[2].position).toBe("<");
  expect(left.querySelectorAll("div")).toHaveLength(story.curtain.stripes);
  expect(left.innerHTML).toContain("bg-stamp");
  expect(left.innerHTML).not.toMatch(/gradient/);
  finishCurtain();
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
  expect(document.activeElement === stage()).toBe(true); // Enter and Space work at once
});

test("no pause, play, previous or next arrow buttons; the whole stage is one button named Next scene", () => {
  setup();
  for (const name of [/pause/i, /play the story/i, /previous/i, /next picture/i]) {
    expect(screen.queryByRole("button", { name })).toBeNull();
  }
  expect(document.querySelectorAll("svg.lucide-chevron-left, svg.lucide-chevron-right, svg.lucide-pause, svg.lucide-play")).toHaveLength(0);
  const button = stage();
  expect(button.getAttribute("aria-label")).toBe("Next scene");
  for (const name of ["absolute", "inset-0", "h-full", "w-full"]) expect(button.className).toContain(name);
  // The close button and the dots are above it, in the Tab order after it.
  const order = Array.from(document.querySelectorAll("button")).map((item) => item.getAttribute("aria-label"));
  expect(order[0]).toBe("Next scene");
  expect(order).toContain("Close the game story");
});

test("a press anywhere on the stage goes to the next scene, in order, up to the quote; before the curtain is open it does nothing", () => {
  setup();
  fireEvent.click(stage());
  expect(counter()).toBe("1 / 11");
  finishCurtain();
  for (let scene = 2; scene <= 11; scene += 1) {
    press();
    expect(counter()).toBe(`${scene} / 11`);
  }
  expect(document.querySelector("[data-story-line]")).toBeNull();
  press(); // from scene 11
  const lines = Array.from(document.querySelectorAll("[data-story-line]"));
  expect(lines.map((line) => line.textContent)).toEqual(stainedQuote);
});

test("a press right after a press does not make a second change; one scene per press", () => {
  setup();
  finishCurtain();
  seconds(1);
  fireEvent.click(stage());
  fireEvent.click(stage());
  fireEvent.click(stage());
  expect(counter()).toBe("2 / 11");
  seconds(story.clickDebounceMs / 1000 + 0.05);
  fireEvent.click(stage());
  expect(counter()).toBe("3 / 11");
});

test("the close button and the dots work on their own and do not move the picture on as well", () => {
  setup();
  finishCurtain();
  fireEvent.click(screen.getByRole("button", { name: "Show picture 5 of 11" }));
  expect(counter()).toBe("5 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Show picture 2 of 11" }));
  expect(counter()).toBe("2 / 11"); // back is allowed
  expect(screen.getByRole("button", { name: "Show picture 2 of 11" }).getAttribute("aria-current")).toBe("true");
  expect(screen.getAllByRole("button", { name: /^Show picture / })).toHaveLength(11);
  fireEvent.click(screen.getByRole("button", { name: "Close the game story" }));
  expect(counter()).toBe("2 / 11");
});

test("keys: arrows move, Enter and Space press the stage, Esc closes", () => {
  const { onClose } = setup();
  finishCurtain();
  const root = document.querySelector("[data-story-root]") as HTMLElement;
  fireEvent.keyDown(root, { key: "ArrowRight" });
  expect(counter()).toBe("2 / 11");
  fireEvent.keyDown(root, { key: "ArrowRight" });
  fireEvent.keyDown(root, { key: "ArrowLeft" });
  expect(counter()).toBe("2 / 11");
  seconds(1);
  fireEvent.keyDown(root, { key: "Enter" });
  expect(counter()).toBe("3 / 11");
  seconds(1);
  fireEvent.keyDown(root, { key: " " });
  expect(counter()).toBe("4 / 11");
  // Space does not pause anything any more.
  expect(screen.queryByRole("button", { name: /pause|play/i })).toBeNull();
  // Esc is the dialog's own: it fires the dialog's cancel and close.
  act(() => (document.querySelector("dialog") as HTMLDialogElement).close());
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("a swipe left goes to the next scene, a swipe right to the one before, and the click after a swipe adds nothing", () => {
  setup();
  finishCurtain();
  const root = document.querySelector("[data-story-root]") as HTMLElement;
  fireEvent.pointerDown(root, { clientX: 300 });
  fireEvent.pointerUp(root, { clientX: 300 - story.swipePx });
  fireEvent.click(stage()); // the click the browser sends after the swipe
  expect(counter()).toBe("2 / 11");
  fireEvent.pointerDown(root, { clientX: 100 });
  fireEvent.pointerUp(root, { clientX: 100 + story.swipePx });
  expect(counter()).toBe("1 / 11");
  fireEvent.pointerDown(root, { clientX: 100 });
  fireEvent.pointerUp(root, { clientX: 100 + story.swipePx - 1 });
  expect(counter()).toBe("1 / 11");
});

test("the close button and the dots are at least 48 px (44 needed) and have names", () => {
  setup();
  expect(screen.getByRole("button", { name: "Close the game story" }).className).toMatch(/h-12 w-12/);
  for (const dot of screen.getAllByRole("button", { name: /^Show picture / })) expect(dot.className).toContain("h-12 w-12");
});

test("captions: every picture has its caption as real text; only the shown one is visible; the announcement reads it", () => {
  setup();
  const captions = Array.from(document.querySelectorAll("[data-story-caption]"));
  expect(captions.map((caption) => caption.textContent)).toEqual(stainedFrames.map((frame) => frame.caption));
  // While the curtain is closed no caption is in view (the first one showed twice).
  expect(captions.filter((caption) => !caption.className.includes("invisible"))).toHaveLength(0);
  finishCurtain();
  expect(captions.filter((caption) => !caption.className.includes("invisible"))).toHaveLength(1);
  // White typewriter text on a plain dark plate with no gradient, bottom and centre, above the dots.
  const first = captions[0] as HTMLElement;
  for (const name of ["font-typewriter", "text-on-accent", "bg-void/70", "text-center"]) expect(first.className).toContain(name);
  expect(first.closest(".bottom-24")).toBeTruthy();
  expect(first.closest(".max-w-sm")).toBeTruthy();
  expect(first.parentElement?.parentElement?.className).toContain("pointer-events-none");
  const live = document.querySelector("[data-story-live]") as HTMLElement;
  expect(live.getAttribute("aria-live")).toBe("polite");
  expect(live.textContent).toBe(`Scene 1 of 11. ${stainedFrames[0].caption}`);
  finishCurtain();
  press();
  expect(live.textContent).toBe(`Scene 2 of 11. ${stainedFrames[1].caption}`);
  // The picture descriptions stay as the list.
  const items = Array.from(document.querySelectorAll("[data-story-words] li")).map((item) => item.textContent);
  expect(items).toEqual(stainedFrames.map((frame) => frame.desc));
});

test("caption motion: the old one goes fast, the new one comes after a short delay, rising, with gsap.set then gsap.to", () => {
  setup();
  finishCurtain();
  gsapMock.set.mockClear();
  gsapMock.to.mockClear();
  press();
  const captions = Array.from(document.querySelectorAll("[data-story-caption]"));
  const out = gsapMock.to.mock.calls.find((call) => call[0] === captions[0])!;
  expect(out[1]).toMatchObject({ autoAlpha: 0, duration: story.caption.outSeconds });
  const coming = gsapMock.to.mock.calls.find((call) => call[0] === captions[1])!;
  // The plate fades in and rises (centred on the moment the typing starts)...
  expect(coming[1]).toMatchObject({
    autoAlpha: 1,
    y: 0,
    duration: story.caption.plateSeconds,
    delay: story.caption.delaySeconds - story.caption.plateSeconds / 2,
  });
  // ...and the letters come one by one after the delay (the typing).
  const typing = gsapMock.to.mock.calls.find((call) => Array.isArray(call[0]) && call[1].delay === story.caption.delaySeconds)!;
  expect(typing[0]).toHaveLength(stainedFrames[1].caption.length - (stainedFrames[1].caption.split(" ").length - 1));
  expect(typing[1]).toMatchObject({ autoAlpha: 1, duration: story.caption.charFadeSec });
  expect(gsapMock.set.mock.calls.some((call) => call[0] === captions[1] && call[1].autoAlpha === 0 && call[1].y === story.caption.rise)).toBe(true);
  expect(story.caption.outSeconds).toBeLessThan(story.caption.plateSeconds);
});

test("auto advance: 10 seconds after the caption is whole the next scene comes; not before; the count waits for the caption", () => {
  setup();
  finishCurtain();
  seconds(60); // the caption is not whole yet: nothing counts
  expect(counter()).toBe("1 / 11");
  finishCaption();
  seconds(story.autoAdvanceSec - 0.1);
  expect(counter()).toBe("1 / 11");
  seconds(0.2);
  expect(counter()).toBe("2 / 11");
  seconds(60); // scene 2's caption is not whole yet
  expect(counter()).toBe("2 / 11");
  expect(story.autoAdvanceSec).toBe(10);
});

test("a press restarts the count in the new scene: a press at second 9 does not skip two scenes", () => {
  setup();
  finishCurtain();
  finishCaption();
  seconds(9);
  press(); // about second 9.3 in scene 1
  expect(counter()).toBe("2 / 11");
  finishCaption();
  seconds(story.autoAdvanceSec - 0.5);
  expect(counter()).toBe("2 / 11");
  seconds(1);
  expect(counter()).toBe("3 / 11");
});

test("a hidden tab does not count; coming back starts the count again", () => {
  setup();
  finishCurtain();
  finishCaption();
  seconds(5);
  Object.defineProperty(document, "hidden", { configurable: true, value: true });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  seconds(60);
  expect(counter()).toBe("1 / 11");
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  seconds(story.autoAdvanceSec - 0.1);
  expect(counter()).toBe("1 / 11");
  seconds(0.2);
  expect(counter()).toBe("2 / 11");
});

test("the end: after picture 11 the quote comes on black, letter for letter; a press before line 2 is whole does nothing; after it, it closes", () => {
  const { onClose } = setup();
  finishCurtain();
  fireEvent.click(screen.getByRole("button", { name: "Show picture 11 of 11" }));
  finishCaption();
  expect(document.querySelector("[data-story-line]")).toBeNull();
  seconds(story.autoAdvanceSec + 0.1); // scene 11 times out: the quote
  const lines = Array.from(document.querySelectorAll("[data-story-line]"));
  expect(lines.map((line) => line.textContent)).toEqual(stainedQuote);
  for (const line of lines) {
    expect(line.className).toContain("font-display");
    expect(line.className).toContain("text-paper");
  }
  // No caption on the quote page, no dots.
  expect(document.querySelector("[data-story-caption]")).toBeNull();
  expect(screen.queryByRole("button", { name: /^Show picture / })).toBeNull();
  expect(screen.getByRole("button", { name: "Back to the shelf" })).toBeTruthy();
  const end = timelines[timelines.length - 1];
  expect(end.calls.map((call) => call.vars.duration)).toEqual([
    story.end.pictureFadeSeconds,
    story.end.lineSeconds,
    story.end.lineSeconds,
    story.end.outSeconds,
  ]);
  expect(end.calls[2].position).toBe(`>+${story.end.pauseSeconds}`);
  expect(end.calls[3].position).toBe(`>+${story.end.restSeconds}`);
  // A press before line 2 is whole is ignored.
  press();
  expect(gsapMock.to.mock.calls.some((call) => call[1]?.duration === story.closeSeconds && call[1]?.opacity === 0)).toBe(false);
  act(() => (end.calls[2].vars.onComplete as () => void)());
  press();
  const fade = gsapMock.to.mock.calls.find((call) => call[1]?.duration === story.closeSeconds && call[1]?.opacity === 0)!;
  act(() => fade[1].onComplete());
  expect(onClose).toHaveBeenCalledTimes(1);
  // If the Visitor does not press, the end timeline closes it by itself.
  expect(typeof end.options.onComplete).toBe("function");
});

test("closing early does not show the quote: a short fade, then closed", () => {
  const { onClose } = setup();
  finishCurtain();
  fireEvent.click(screen.getByRole("button", { name: "Close the game story" }));
  const fade = gsapMock.to.mock.calls.find((call) => call[1]?.duration === story.closeSeconds && call[1]?.opacity === 0)!;
  expect(fade[1].opacity).toBe(0);
  expect(document.querySelector("[data-story-line]")).toBeNull();
  act(() => fade[1].onComplete());
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("with reduced motion: no GSAP, no curtain, no timer, no caption fade; presses change the scene at once; the quote is still", () => {
  const { onClose } = setup({ reducedMotion: true });
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(document.querySelector("[data-story-curtain]")).toBeNull();
  // The caption is just there.
  const caption = document.querySelector("[data-story-caption]:not(.invisible)") as HTMLElement;
  expect(caption.textContent).toBe(stainedFrames[0].caption);
  expect(caption.style.opacity).toBe("");
  seconds(120);
  expect(counter()).toBe("1 / 11");
  press();
  expect(counter()).toBe("2 / 11");
  fireEvent.click(screen.getByRole("button", { name: "Show picture 11 of 11" }));
  press();
  const lines = Array.from(document.querySelectorAll("[data-story-line]")).map((line) => line.textContent);
  expect(lines).toEqual(stainedQuote);
  expect((document.querySelector("[data-story-pictures]") as HTMLElement).className).toContain("invisible");
  fireEvent.click(screen.getByRole("button", { name: "Back to the shelf" }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("the source keeps GSAP's rules: no gsap.from, no CSS transition except on the <img>, no arbitrary values, no gradient", () => {
  const source = readFileSync("components/story/StoryDialog.tsx", "utf8");
  expect(source).not.toMatch(/gsap\.from\(|\.fromTo\(|gsap\.fromTo/);
  const lines = source.split("\n").filter((line) => line.includes("transition"));
  expect(lines).toHaveLength(1);
  expect(lines[0]).toContain("transition-opacity duration-base");
  expect(source).not.toMatch(/\[[0-9.]+(px|vh|rem|%)\]|-\[#|bg-gradient|linear-gradient/);
});

test("leaving in the middle leaves no timer behind, and opening again starts clean at scene 1 with a curtain", () => {
  const first = setup();
  finishCurtain();
  const quiet = vi.getTimerCount(); // whatever React itself keeps
  finishCaption();
  expect(vi.getTimerCount()).toBe(quiet + 1); // the ten second count
  first.view.unmount();
  expect(vi.getTimerCount()).toBeLessThanOrEqual(quiet); // the ten second count is gone
  setup();
  expect(counter()).toBe("1 / 11");
  expect(document.querySelector("[data-story-curtain='left']")).toBeTruthy();
});
