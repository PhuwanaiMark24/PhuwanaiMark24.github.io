// Scene 4 ("How I work"): render the scene alone with GSAP mocked, and check
// what a Visitor reads, what the scene asks GSAP to do, and the camera maths.
// Real scrolling, the sticky stage and the pictures are checked in a browser.
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync, statSync } from "node:fs";
import { fireEvent, render, screen, within } from "@testing-library/react";
import SceneFour from "@/components/story/SceneFour";
import {
  board,
  boardBox,
  boardStops,
  boardZoom,
} from "@/components/story/motion";
import {
  boardColumns,
  boardImageAlt,
  certificate,
  certificateImage,
  closeLabel,
  howIWorkCard,
  howIWorkQuote,
  stickyNote,
} from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  registerPlugin: vi.fn(),
  set: vi.fn(),
  to: vi.fn(),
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
    to: gsapMock.to,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { create: vi.fn() } }));

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; loading?: string },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={ref}
        src={props.src}
        alt={props.alt}
        className={props.className}
        loading={props.loading as "lazy" | "eager" | undefined}
      />
    );
  }),
}));

// jsdom has no <dialog>.showModal()/close(). These stand in for the browser.
// (Esc and the focus the browser gives back are checked in a real browser:
// scripts/check-browser.mjs.)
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

type Step = { kind: "to" | "fromTo"; target: unknown; vars: Record<string, unknown>; at: number };
let steps: Step[] = [];
let settings: { scrollTrigger: Record<string, unknown>; onUpdate?: () => void } | null = null;
// The progress the fake timeline reports (the scroll's progress, 0 to 1).
let progress = 0;

beforeEach(() => {
  steps = [];
  settings = null;
  progress = 0;
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((config: { scrollTrigger: Record<string, unknown>; onUpdate?: () => void }) => {
    settings = config;
    const recorder = {
      progress: () => progress,
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "to", target, vars, at });
        return recorder;
      },
      fromTo: (target: unknown, _from: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ kind: "fromTo", target, vars, at });
        return recorder;
      },
    };
    return recorder;
  });
});

// What the content draft says (docs/v2/v2-content-draft.md §1 and §3), typed out
// here on purpose: the test must fail if content/story.ts drifts from it.
const draft = {
  epigraph: "Good ideas are everywhere. Few survive unless you dare to be different.",
  card: "I gather the data, study the algorithm, and choose the approach. Then I brief AI to write the code, and I read it to make sure it works.",
  event: "AI HACKATHON ROUTE OPTIMIZATION 2026",
  where: "Bangkok University · 17 Oct 2026",
};

test("the words are exactly the Owner's confirmed text", () => {
  expect(howIWorkQuote).toBe(draft.epigraph);
  expect(howIWorkCard.text).toBe(draft.card);
  expect(certificate.event).toBe(draft.event);
  expect(certificate.where).toBe(draft.where);
  expect(certificate.stamp.join(" ")).toBe("Honorable Mention");
  expect(boardColumns).toEqual(["To do", "Doing", "Done"]);
});

test("a Visitor reads the chapter, the certificate with its stamp, and the story card", () => {
  render(<SceneFour reducedMotion={false} />);

  expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("How I work");
  expect(screen.getByText(draft.epigraph)).toBeTruthy();
  expect(screen.getByText("CHAPTER 04")).toBeTruthy();
  const certificateBox = document.querySelector("[data-certificate]") as HTMLElement;
  expect(within(certificateBox).getByRole("heading", { level: 3 }).textContent).toBe("CERTIFICATE");
  expect(within(certificateBox).getByText(draft.event)).toBeTruthy();
  expect(within(certificateBox).getByText(draft.where)).toBeTruthy();
  // The stamp is real text, read once, as "Honorable Mention".
  expect(document.querySelector("[data-stamp]")?.textContent).toBe("Honorable Mention");
  expect(screen.getByText(draft.card)).toBeTruthy();
  expect(document.body.textContent).not.toContain("[[TODO");
  // Not taken from Figma: not confirmed by the Owner.
  expect(document.body.textContent).not.toMatch(/first competition/i);
});

test("the picture has an alt and is lazy; Post-it and labels are hidden from a screen reader", () => {
  render(<SceneFour reducedMotion={false} />);

  const photo = screen.getByRole("img", { name: boardImageAlt });
  expect(photo.getAttribute("loading")).toBe("lazy");
  expect(boardImageAlt).not.toMatch(/xbox|playstation|nintendo/i);
  expect(document.querySelector("[data-board-sheet]")?.getAttribute("aria-hidden")).toBe("true");
  for (const name of boardColumns) {
    expect(screen.getByText(name, { selector: "[aria-hidden='true']" })).toBeTruthy();
  }
  // The only buttons are the note button (inert until the Post-it lands) and the
  // certificate button: no link, and the closed dialogs' own Close buttons are
  // not reachable.
  expect(
    screen.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent),
  ).toEqual([stickyNote.buttonLabel, certificateImage.buttonLabel]);
  expect(screen.queryAllByRole("link")).toHaveLength(0);
});

test("the certificate button opens a dialog with the blurred photo, and closes it", () => {
  render(<SceneFour reducedMotion={false} />);

  const dialog = document.querySelector("dialog") as HTMLDialogElement;
  expect(dialog.hasAttribute("open")).toBe(false);
  const button = screen.getByRole("button", { name: certificateImage.buttonLabel });
  expect(button.getAttribute("type")).toBe("button");
  // The button is on the story card, so it appears with it.
  expect(document.querySelector("[data-story-card]")?.contains(button)).toBe(true);

  fireEvent.click(button);
  expect(dialog.hasAttribute("open")).toBe(true);
  expect(document.documentElement.style.overflow).toBe("hidden");
  const photo = within(dialog).getByRole("img", { name: certificateImage.alt });
  expect(photo.getAttribute("src")).toBe("/story/certificate.webp");

  fireEvent.click(within(dialog).getByRole("button", { name: closeLabel }));
  expect(dialog.hasAttribute("open")).toBe(false);
  // The scroll lock is given back exactly as it was.
  expect(document.documentElement.style.overflow).toBe("");
  // And it can be opened again.
  fireEvent.click(button);
  expect(dialog.hasAttribute("open")).toBe(true);
});

test("the dialog does not undo a scroll lock that was already there", () => {
  document.documentElement.style.overflow = "hidden";
  render(<SceneFour reducedMotion={false} />);
  fireEvent.click(screen.getByRole("button", { name: certificateImage.buttonLabel }));
  fireEvent.click(screen.getByRole("button", { name: closeLabel }));
  expect(document.documentElement.style.overflow).toBe("hidden");
  document.documentElement.style.overflow = "";
});

test("with reduced motion the button is there too", () => {
  render(<SceneFour reducedMotion={true} />);
  fireEvent.click(screen.getByRole("button", { name: certificateImage.buttonLabel }));
  expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(true);
});

test("the story card is hidden with visibility until it appears, so Tab cannot reach its button early", () => {
  render(<SceneFour reducedMotion={false} />);
  const card = document.querySelector("[data-story-card]");
  const start = gsapMock.set.mock.calls.find((call) => call[0] === card);
  expect(start?.[1]).toMatchObject({ autoAlpha: 0 });
  const show = steps.find((step) => step.target === card);
  expect(show?.vars).toMatchObject({ autoAlpha: 1 });
});

test("the certificate photo: exact alt, blurred file in the repo, shown unoptimized", () => {
  expect(certificateImage.alt).toBe(
    "Certificate of honorable mention, AI Hackathon Route Optimization 2026, Bangkok University, 17 October 2026; signatures blurred",
  );
  expect(certificateImage.buttonLabel).toBe("View original certificate");
  expect(statSync("public/story/certificate.webp").size).toBeGreaterThan(0);
  // The dialog shows it with next/image `unoptimized`, with the real size.
  const source = readFileSync("components/story/CertificateDialog.tsx", "utf8");
  expect(source).toContain("unoptimized");
  expect(source).toContain("certificateImage.alt");
  expect(source).not.toMatch(/\w-\[/);
});

test("the track is tall and its stage sticks; nothing above the stage clips", () => {
  render(<SceneFour reducedMotion={false} />);

  const track = document.querySelector("[data-board-track]") as HTMLElement;
  const stage = document.querySelector("[data-board-stage]") as HTMLElement;
  expect(track.className).toContain("h-board-scroll");
  expect(stage.className).toContain("sticky");
  expect(stage.className).toContain("h-screen");
  expect(track.className).not.toMatch(/overflow/);
  expect(track.parentElement?.className ?? "").not.toMatch(/overflow/);
});

test("with motion, one scrubbed timeline over the track does the whole scene", () => {
  render(<SceneFour reducedMotion={false} />);

  const track = document.querySelector("[data-board-track]");
  expect(gsapMock.timeline).toHaveBeenCalledTimes(1);
  expect(settings?.scrollTrigger.trigger).toBe(track);
  expect(settings?.scrollTrigger.scrub).toBe(board.scrub);
  expect(settings?.scrollTrigger.start).toBe("top top");
  expect(settings?.scrollTrigger.end).toBe("bottom bottom");
  expect(settings?.scrollTrigger.invalidateOnRefresh).toBe(true);
  expect(settings?.scrollTrigger.once).toBeUndefined();

  const at = (selector: string) =>
    steps.filter((step) => step.target === document.querySelector(selector)).map((step) => step.at);
  expect(at("[data-certificate]")).toEqual([board.certificate.at]);
  expect(at("[data-stamp]")).toEqual([board.stamp.at]);
  expect(at("[data-story-card]")).toEqual([board.card.at]);
  // The chapter card steps aside for the certificate and may come back.
  expect(at("[data-chapter-card]")).toEqual([
    board.toCertificate.at,
    board.toWall.at + board.toWall.duration / 2,
  ]);
  expect(at("[data-board-camera]")).toEqual([board.toCertificate.at, board.toWall.at]);
  // The Post-it appears, then moves twice (To do -> Doing -> Done).
  expect(at("[data-board-sheet]")).toEqual([board.sheet.appear.at, ...board.sheet.moves.map((move) => move.at)]);
  // The last tween of the timeline sits at 1, so progress = scroll progress.
  expect(steps[steps.length - 1].at).toBe(1);
});

test("the order of the scene: sheet, camera to the certificate, text, stamp, camera back, card", () => {
  const times = [
    board.sheet.appear.at,
    board.sheet.moves[0].at,
    board.sheet.moves[1].at,
    board.toCertificate.at,
    board.certificate.at,
    board.stamp.at,
    board.toWall.at,
    board.card.at,
  ];
  expect([...times].sort((a, b) => a - b)).toEqual(times);
  // Each step ends before the next starts, and all end before the end of the track.
  expect(board.sheet.moves[0].at + board.sheet.moves[0].duration).toBeLessThanOrEqual(board.sheet.moves[1].at);
  expect(board.sheet.moves[1].at + board.sheet.moves[1].duration).toBeLessThanOrEqual(board.toCertificate.at);
  expect(board.toCertificate.at + board.toCertificate.duration).toBeLessThanOrEqual(board.certificate.at);
  expect(board.certificate.at + board.certificate.duration).toBeLessThanOrEqual(board.stamp.at);
  expect(board.stamp.at + board.stamp.duration).toBeLessThanOrEqual(board.toWall.at);
  expect(board.toWall.at + board.toWall.duration).toBeLessThanOrEqual(board.card.at);
  expect(board.card.at + board.card.duration).toBeLessThanOrEqual(1);
});

test("with reduced motion nothing is made to move and every part is there, in its last state", () => {
  render(<SceneFour reducedMotion={true} />);

  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  const track = document.querySelector("[data-board-track]") as HTMLElement;
  const stage = document.querySelector("[data-board-stage]") as HTMLElement;
  expect(track.className).not.toContain("h-board-scroll");
  expect(stage.className).toContain("h-screen");
  // The cards come under the photo, in the page flow, so they never cover it.
  expect(stage.contains(document.querySelector("[data-story-card]"))).toBe(false);
  expect(stage.contains(document.querySelector("[data-chapter-card]"))).toBe(false);
  // The Post-it is in Done; the stamp and card are shown (no opacity-0 start).
  const last = board.sheet.stops[board.sheet.stops.length - 1];
  expect((document.querySelector("[data-board-sheet]") as HTMLElement).style.left).toBe(`${last.x}%`);
  expect((document.querySelector("[data-stamp]") as HTMLElement).className).toContain("opacity-90");
  expect(screen.getByText(draft.card)).toBeTruthy();
});

test("the camera never shows the edge of the photo, on any screen", () => {
  const screens = [
    { width: 1920, height: 1080 },
    { width: 1280, height: 650 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 390, height: 667 },
    { width: 2560, height: 1080 },
  ];
  for (const stage of screens) {
    const box = boardBox(stage, 50);
    const stops = boardStops(stage);
    for (const stop of [stops.kanban, stops.certificate, stops.wall]) {
      const left = stop.scale * box.left + stop.x;
      const right = stop.scale * (box.left + box.width) + stop.x;
      const top = stop.scale * box.top + stop.y;
      const bottom = stop.scale * (box.top + box.height) + stop.y;
      expect(left).toBeLessThanOrEqual(0.001);
      expect(right).toBeGreaterThanOrEqual(stage.width - 0.001);
      expect(top).toBeLessThanOrEqual(0.001);
      expect(bottom).toBeGreaterThanOrEqual(stage.height - 0.001);
    }
  }
});

test("on a phone the camera stays on the certificate at the end and the chapter card stays out", () => {
  const phone = boardStops({ width: 390, height: 844 });
  expect(phone.wall.x).toBeCloseTo(phone.certificate.x, 6);
  expect(phone.cardAtEnd).toBe(false);
  const desktop = boardStops({ width: 1920, height: 1080 });
  expect(desktop.wall.scale).toBe(1);
  expect(desktop.cardAtEnd).toBe(true);
  expect(boardStops({ width: 1280, height: 650 }).cardAtEnd).toBe(true);
  expect(boardStops({ width: 820, height: 1180 }).cardAtEnd).toBe(false);
});

test("the zoom stays within 1.5 and the certificate mat is fully on screen when it zooms", () => {
  // The framed mat in the photo: 56.3-85.4% across, 14-55.6% down.
  const mat = { left: 56.3, right: 85.4, top: 14, bottom: 55.6 };
  const screens = [
    { width: 1920, height: 1080 },
    { width: 1280, height: 650 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
    { width: 2560, height: 1080 },
  ];
  for (const stage of screens) {
    const zoom = boardZoom(stage);
    expect(zoom).toBeGreaterThanOrEqual(1);
    expect(zoom).toBeLessThanOrEqual(1.5);
    const stop = boardStops(stage).certificate;
    const box = boardBox(stage, 50);
    const x = (percent: number) => stop.scale * (box.left + (percent / 100) * box.width) + stop.x;
    const y = (percent: number) => stop.scale * (box.top + (percent / 100) * box.height) + stop.y;
    if (stage.width >= 820) {
      expect(x(mat.left)).toBeGreaterThanOrEqual(0);
      expect(x(mat.right)).toBeLessThanOrEqual(stage.width);
      expect(y(mat.top)).toBeGreaterThanOrEqual(0);
      expect(y(mat.bottom)).toBeLessThanOrEqual(stage.height);
    }
  }
  expect(boardZoom({ width: 390, height: 844 })).toBe(1);
  expect(boardZoom({ width: 1920, height: 1080 })).toBe(board.zoom.max);
});

test("the moving Post-it never covers a Post-it that is in the photo", () => {
  // The Post-its in the photo, measured on room-board.webp (2560x1440), as
  // [left, top, right, bottom] in photo px. Rows: 1, 2, 3 of each column.
  const inPhoto = [
    [152, 188, 262, 296], [320, 188, 430, 296],
    [152, 332, 262, 442], [326, 332, 430, 442],
    [152, 478, 262, 586], [326, 478, 430, 588],
    [480, 188, 588, 296], [600, 188, 710, 296],
    [484, 332, 590, 442], [604, 332, 710, 446],
    [756, 190, 862, 298], [888, 190, 996, 300],
    [756, 332, 862, 440],
  ];
  const size = (board.sheet.size / 100) * 2560;
  for (const stop of board.sheet.stops) {
    const cx = (stop.x / 100) * 2560;
    const cy = (stop.y / 100) * 1440;
    const sheet = [cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2];
    for (const note of inPhoto) {
      const apart = sheet[2] <= note[0] || sheet[0] >= note[2] || sheet[3] <= note[1] || sheet[1] >= note[3];
      expect(apart).toBe(true);
    }
  }
});

test("the scene uses only tokens: no arbitrary values, and the new tokens exist", () => {
  const source = readFileSync("components/story/SceneFour.tsx", "utf8");
  const chapterCard = readFileSync("components/story/ChapterCard.tsx", "utf8");
  expect(source).not.toMatch(/\w-\[/);
  expect(chapterCard).not.toMatch(/\w-\[/);
  const css = readFileSync("app/globals.css", "utf8");
  for (const token of [
    "--spacing-board-scroll",
    "--spacing-story-card-w",
    "--spacing-seal-w",
    "--spacing-seal-h",
    "--tilt-left-xl",
    "--text-seal",
    "--text-cert-title",
  ]) {
    expect(css).toContain(token);
  }
  // Nothing GSAP controls has a CSS transition on opacity, transform or position.
  expect(source).not.toMatch(/transition-|duration-/);
});

test("the photo is within the size budget", () => {
  expect(statSync("public/story/rooms/room-board.webp").size).toBeLessThanOrEqual(300 * 1024);
});
