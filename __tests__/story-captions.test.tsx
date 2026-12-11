// The marks in the game story captions (*strong*, _light_): the parser, the
// eleven captions, and how the dialog draws them (real GSAP, Strict Mode).
import { StrictMode, forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { beforeAll, beforeEach, afterEach, expect, test, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { gsap } from "gsap";
import StoryDialog from "@/components/story/StoryDialog";
import { story } from "@/components/story/motion";
import { parseCaption, plainCaption, stainedFrames, stainedLabels, stainedQuote } from "@/content/story";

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
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  vi.useFakeTimers();
  gsap.ticker.lagSmoothing(0);
});
afterEach(() => {
  vi.useRealTimers();
});

const markups = [
  "At *dawn*, I stood at the foot of a *mountain* that looked _far too tall_.",
  "At *noon*, up on the rock, I met a *dragon*, and we chose to go on *together*.",
  "By *sunset*, we were flying low over the sea, _side by side_.",
  "*Night* came and the sea went dark. _We kept flying under the stars._",
  "A *new morning*, bright and hot. _A far city lay below us_, and it felt like *hope*.",
  "We landed in a *river*, drank together, and rested in the _cool shade of the forest_.",
  "At sunset the *desert* burned, and a *sandstorm* was always ready to strike. _We kept going._",
  "*Night* again, a snowstorm, and creatures hiding in the dark. _We stayed close_ and fought through.",
  "Then a mountain so high that the *snow* never stopped. _The cold was brutal_, and still we did *not* stop.",
  "At the very *top*, above the clouds, we finally rested and watched the *aurora*.",
  "*Shooting stars* crossed the sky, and a great *comet* with them. We made a wish, *together*.",
];

test("the parser cuts a caption into normal, strong and light pieces", () => {
  expect(parseCaption("At *dawn*, a _tall_ one.")).toEqual([
    { text: "At ", style: "normal" },
    { text: "dawn", style: "strong" },
    { text: ", a ", style: "normal" },
    { text: "tall", style: "light" },
    { text: " one.", style: "normal" },
  ]);
  expect(plainCaption("At *dawn*, a _tall_ one.")).toBe("At dawn, a tall one.");
  expect(parseCaption("no marks")).toEqual([{ text: "no marks", style: "normal" }]);
});

test("a mark left over is an error, never text on the screen", () => {
  expect(() => parseCaption("At *dawn, I stood")).toThrow();
  expect(() => parseCaption("a _b")).toThrow();
});

test("all eleven captions parse, keep their words, and have no mark and no colon left", () => {
  expect(stainedFrames).toHaveLength(11);
  stainedFrames.forEach((frame, position) => {
    expect(frame.caption).toBe(markups[position].replace(/[*_]/g, ""));
    expect(frame.segments.map((segment) => segment.text).join("")).toBe(frame.caption);
    expect(frame.caption).not.toMatch(/[*_:]/);
    for (const segment of frame.segments) expect(segment.text).not.toMatch(/[*_]/);
    expect(frame.segments.some((segment) => segment.style === "strong")).toBe(true);
  });
});

function Harness({ reduced }: { reduced: boolean }) {
  return (
    <StrictMode>
      <StoryDialog
        frames={stainedFrames}
        quote={stainedQuote}
        labels={stainedLabels}
        open
        warm
        reducedMotion={reduced}
        onClose={() => {}}
      />
    </StrictMode>
  );
}

test("the dialog draws strong and light letters in their own look, with no marks on the screen, and one plain sentence for a screen reader", () => {
  render(<Harness reduced />);
  const caption = document.querySelector("[data-story-caption]:not(.invisible)") as HTMLElement;
  expect(caption.textContent).toBe(stainedFrames[0].caption);
  expect(caption.textContent).not.toMatch(/[*_]/);
  const letters = Array.from(caption.querySelectorAll<HTMLElement>("[data-char]"));
  const text = (selector: string) =>
    letters.filter((letter) => letter.matches(selector)).map((letter) => letter.textContent).join("");
  expect(text(".font-display")).toBe("dawnmountain");
  expect(text(".text-small")).toBe("fartootall");
  // The live region reads the plain sentence once.
  const live = document.querySelector("[data-story-live]") as HTMLElement;
  expect(live.textContent).toBe(`Scene 1 of 11. ${stainedFrames[0].caption}`);
});

test("with motion the typing still ends with the whole sentence, marks and all (Strict Mode)", () => {
  render(<Harness reduced={false} />);
  const run = (seconds: number) =>
    act(() => {
      gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + seconds);
      vi.advanceTimersByTime(seconds * 1000);
    });
  run(story.fadeInSeconds + story.curtain.seconds + 0.1);
  run(story.caption.delaySeconds + story.caption.typeMaxSec + 0.1);
  const caption = document.querySelector("[data-story-caption]:not(.invisible)") as HTMLElement;
  const letters = Array.from(caption.querySelectorAll<HTMLElement>("[data-char]"));
  expect(letters.every((letter) => letter.style.visibility !== "hidden" && letter.style.opacity !== "0")).toBe(true);
  expect(caption.textContent).toBe(stainedFrames[0].caption);
  fireEvent.click(document.querySelector("[data-story-advance]")!);
});

test("only the project's own fonts and no fake bold: no font-bold, no new font, no arbitrary value in the look", () => {
  const source = readFileSync("components/story/StoryDialog.tsx", "utf8");
  const look = source.slice(source.indexOf("const segmentLook"), source.indexOf("function TypedText"));
  expect(look).toContain("font-display text-entry-title");
  expect(look).not.toMatch(/font-bold|font-semibold|\[[^\]]*\]/);
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--text-entry-title--font-weight: 400/);
});
