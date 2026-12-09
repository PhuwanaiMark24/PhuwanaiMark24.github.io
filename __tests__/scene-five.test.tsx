// Scene 5 ("Where I've been"): render the scene alone with GSAP mocked, and
// check what a Visitor sees, what the scene asks GSAP to do, and how the long
// text dialog behaves. The real <dialog>, the real scrolling and the real
// focus are checked by hand in a browser (jsdom has no showModal): see the
// ticket 10 report and the browser check in ticket 13.
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync, statSync } from "node:fs";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import SceneFive from "@/components/story/SceneFive";
import { chapters } from "@/components/story/chapters";
import { entriesShownAt, sky, skyPhaseAt } from "@/components/story/motion";
import {
  closeLabel,
  skyImages,
  timePhases,
  timeline,
  whereIveBeenQuote,
} from "@/content/story";

const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  registerPlugin: vi.fn(),
  to: vi.fn(),
  from: vi.fn(),
  set: vi.fn(),
  timeline: vi.fn(),
  create: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    to: gsapMock.to,
    from: gsapMock.from,
    set: gsapMock.set,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: gsapMock.create },
}));

vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; loading?: string; priority?: boolean },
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
        data-priority={props.priority ? "true" : undefined}
      />
    );
  }),
}));

// The timeline is faked: it records every tween added to it (target, values and
// start time) and the settings it was made with.
type Step = { target: unknown; vars: Record<string, unknown>; at: number };
type ScrollSettings = {
  trigger: unknown;
  start: string;
  end: string;
  scrub: number;
  once?: boolean;
  onUpdate: (self: { progress: number }) => void;
};
let steps: Step[] = [];
let settings: { scrollTrigger: ScrollSettings } | null = null;

// jsdom has no <dialog>.showModal()/close(). These stand in for the browser:
// open it, close it, and say "close" when it closes. (Esc and the focus the
// browser gives back are NOT tested here: they are checked in a real browser.)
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

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? matches : true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  steps = [];
  settings = null;
  document.documentElement.style.overflow = "";
  Object.values(gsapMock).forEach((mock) => mock.mockClear());
  gsapMock.timeline.mockImplementation((config: { scrollTrigger: ScrollSettings }) => {
    settings = config;
    const recorder = {
      to: (target: unknown, vars: Record<string, unknown>, at: number) => {
        steps.push({ target, vars, at });
        return recorder;
      },
    };
    return recorder;
  });
  setReducedMotion(false);
});

// What the content draft says (docs/v2/v2-content-draft.md §1 and §4), typed
// out here on purpose: the test must fail if content/story.ts drifts from it.
const draft = [
  {
    date: "17 Oct 2026",
    title: "AI Hackathon",
    line: "Honorable Mention, 30 finalists from 264 teams. My dispatch solver hit the target 4 of 4 days (baseline: 0).",
    long: "At the AI Hackathon Route Optimization 2026, hosted by Bangkok University, 264 teams competed and 30 reached the final. We earned an Honorable Mention. My part: I collected the data, studied routing algorithms and chose how to adapt them, then briefed AI to write the code. I read that code to check it was correct. The solver hit the service target on 4 of 4 days (baseline: 0), raised contribution by 26.4%, and wasted no concrete.",
  },
  {
    date: "Oct 2026 – present",
    title: "CEDT Solution : Capstone",
    line: "UX/UI and frontend on a live platform, working with backend, DevOps and PM.",
    long: "CEDT Solution is the student developer club that works like the department's software house. Students design, solve problems and build real products that the department uses, and the platform keeps growing. On the Capstone platform I work as the UX/UI designer and frontend developer, together with backend, DevOps and a project manager. Every two weeks we report progress to the TAs and professors.",
  },
  {
    date: "Nov 2026 – present",
    title: "Website (this portfolio)",
    line: "Built from zero. Simple v1, scroll-story v2, and a 3D v3 on the way.",
    long: "I built this site from zero to show real progress. Version 1 was simple, with a few small features. Version 2 turns the page into a story you scroll through, scene by scene. Version 3 is planned: 3D, with a full backend connected so visitors can interact.",
  },
];

const track = () => document.querySelector("[data-sky-track]") as HTMLElement;
const stage = () => document.querySelector("[data-sky-stage]") as HTMLElement;
const badge = () => document.querySelector("[data-time-badge]") as HTMLElement;
const cards = () => screen.getAllByRole("button", { name: /./ }).filter((el) => el.hasAttribute("data-entry-card"));
const dialog = () => document.querySelector("dialog") as HTMLDialogElement;
// The Visitor scrolled to this share (0 to 1) of the scene.
const scrollTo = (progress: number) => act(() => settings!.scrollTrigger.onUpdate({ progress }));

test("the copy in content/story.ts is exactly the content draft (dates, titles, lines, long texts, quote)", () => {
  expect(timeline.map(({ date, title, line, long }) => ({ date, title, line, long }))).toEqual(draft);
  expect(whereIveBeenQuote).toBe("Everything moves so fast, you forget who you are.");
});

test("scene 5 has the chapter card: tape, CHAPTER 05, the chapter name as h2 and the quote under it", () => {
  render(<SceneFive reducedMotion={false} />);

  const chapter = chapters[5];
  const heading = screen.getByRole("heading", { level: 2, name: chapter.name });
  const card = heading.parentElement as HTMLElement;
  expect(card.textContent).toContain(`CHAPTER ${chapter.number}`);
  expect(within(card).getByText(whereIveBeenQuote)).toBeTruthy();
  expect(card.className).toContain("tilt-right-md"); // Figma: -1.5 (Figma turns the other way)
  expect(card.className).toContain("bg-paper");
  expect(card.querySelector("[class*='bg-tape']")?.className).toContain("-top-2");
});

test("the three entries are a list of real buttons with the exact date, title and one line", () => {
  render(<SceneFive reducedMotion={false} />);

  const list = screen.getByRole("list");
  expect(list.tagName).toBe("OL");
  const buttons = within(list).getAllByRole("button");
  expect(buttons).toHaveLength(3);
  buttons.forEach((button, index) => {
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    expect(button.textContent).toBe(`${draft[index].date}${draft[index].title}${draft[index].line}`);
  });
});

test("entry cards are tilted +1.5, -1.5, +1.5 with their own tape, and are at least as big as Figma's 340x112", () => {
  render(<SceneFive reducedMotion={false} />);

  const expected = ["tilt-right-md", "tilt-left-md", "tilt-right-md"];
  const tapes = ["bg-sticky-yellow", "bg-sticky-blue", "bg-sticky-pink"];
  cards().forEach((card, index) => {
    const classes = card.className.split(/\s+/);
    expect(classes).toContain(expected[index]);
    expect(classes).toContain("bg-paper");
    expect(classes).toContain("min-h-entry-h");
    expect(card.querySelector("[aria-hidden='true']")?.className).toContain(tapes[index]);
    expect(card.parentElement!.className).toContain("md:w-entry-w");
  });
});

test("hover lifts a card with `top` and a darker shadow, never with a CSS transition on what GSAP controls", () => {
  render(<SceneFive reducedMotion={false} />);

  for (const card of cards()) {
    const classes = card.className.split(/\s+/);
    for (const name of ["transition-lift", "hover:-top-1", "hover:shadow-paper-lifted", "motion-reduce:hover:top-0", "cursor-pointer"]) {
      expect(classes).toContain(name);
    }
    expect(classes).not.toContain("transition-all");
    expect(classes).not.toContain("transition");
    expect(classes.filter((name) => /^transition-(opacity|transform|colors)/.test(name))).toEqual([]);
    expect(classes.filter((name) => /^(hover:)?(-?translate|scale|rotate)/.test(name))).toEqual([]);
  }
});

test("the timeline is one scrubbed timeline over the whole track, not `once`, so scrolling back undoes it", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(gsapMock.timeline).toHaveBeenCalledTimes(1);
  const scrollTrigger = settings!.scrollTrigger;
  expect(scrollTrigger.trigger).toBe(track());
  expect(scrollTrigger.start).toBe("top top");
  expect(scrollTrigger.end).toBe("bottom bottom");
  expect(scrollTrigger.scrub).toBe(sky.scrub);
  expect(scrollTrigger.once).toBeUndefined();
  expect(gsapMock.from).not.toHaveBeenCalled();
});

test("the sky fades to dusk, then to night, at the times in motion.ts; the sunset is the base", () => {
  render(<SceneFive reducedMotion={false} />);

  const images = Array.from(stage().querySelectorAll("[data-sky-layer]")) as HTMLElement[];
  expect(images.map((el) => el.dataset.skyLayer)).toEqual(["sunset", "dusk", "night"]);
  const [, dusk, night] = images;
  const fade = (el: HTMLElement) => steps.find((step) => step.target === el && step.vars.opacity === 1)!;
  expect(fade(dusk).at).toBe(sky.dusk.at);
  expect(fade(dusk).vars.duration).toBe(sky.dusk.duration);
  expect(fade(night).at).toBe(sky.night.at);
  expect(fade(night).vars.duration).toBe(sky.night.duration);
  // Night starts after dusk is done, and both are inside the track.
  expect(sky.night.at).toBeGreaterThanOrEqual(sky.dusk.at + sky.dusk.duration);
  expect(sky.night.at + sky.night.duration).toBeLessThanOrEqual(1);
});

test("the timeline lasts exactly 1, so its progress is the scroll's progress", () => {
  render(<SceneFive reducedMotion={false} />);

  const last = steps[steps.length - 1];
  expect(last.at).toBe(1);
  expect(last.vars.duration).toBe(0);
  for (const step of steps) {
    expect(step.at + (Number(step.vars.duration) || 0)).toBeLessThanOrEqual(1);
  }
});

test("the cards are hidden first (set), then each one appears in turn (to) while its dashed outline goes", () => {
  render(<SceneFive reducedMotion={false} />);

  const hidden = gsapMock.set.mock.calls.find(
    (call) => Array.isArray(call[0]) && call[0].length === 3 && call[0].every((el: Element) => el.hasAttribute("data-entry-card")),
  )!;
  expect(hidden[1]).toEqual({ opacity: 0, y: sky.fly });
  cards().forEach((card, index) => {
    const appear = steps.find((step) => step.target === card)!;
    expect(appear.vars).toMatchObject({ opacity: 1, y: 0, duration: sky.entries[index].duration });
    expect(appear.at).toBe(sky.entries[index].at);
    const outline = steps.find((step) => step.target === card.parentElement!.querySelector("[data-entry-outline]"))!;
    expect(outline.vars.opacity).toBe(0);
    expect(outline.at).toBe(sky.entries[index].at);
  });
  // The cards appear one after another, in order.
  const starts = sky.entries.map((entry) => entry.at);
  expect([...starts].sort((a, b) => a - b)).toEqual(starts);
});

test("each card shows with its own picture of the sky: card 1 at sunset, card 2 by dusk, card 3 by night", () => {
  // The time badge, the sky and the cards agree (Figma S5A, S5B, S5C).
  expect(skyPhaseAt(sky.entries[0].at)).toBe(0);
  expect(skyPhaseAt(sky.entries[1].at)).toBe(1);
  expect(skyPhaseAt(sky.entries[2].at)).toBe(2);
});

test("the time badge says sunset, dusk or night as the sky changes, as one piece of text", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(badge().textContent).toBe("sunset");
  scrollTo(sky.dusk.at + sky.dusk.duration * 0.6);
  expect(badge().textContent).toBe("dusk");
  scrollTo(sky.night.at + sky.night.duration * 0.6);
  expect(badge().textContent).toBe("night");
  scrollTo(0.1); // scrolling back
  expect(badge().textContent).toBe("sunset");
  expect(timePhases).toEqual(["sunset", "dusk", "night"]);
  expect(badge().className).toContain("w-badge-w");
  expect(badge().className).toContain("h-badge-h");
  expect(badge().className).toContain("rounded-full");
  expect(badge().getAttribute("aria-live")).toBeNull();
  // Narrow: above the skip link (bottom-4, 34px tall); wide: in the corner (Figma).
  expect(badge().className.split(/\s+/)).toEqual(expect.arrayContaining(["bottom-16", "md:bottom-6"]));
});

test("a card that has not appeared yet is out of the Tab order, but its text is still there for a screen reader", () => {
  render(<SceneFive reducedMotion={false} />);

  // At the top of the scene nothing has appeared.
  for (const card of cards()) {
    expect(card.getAttribute("tabindex")).toBe("-1");
    expect(card.hasAttribute("inert")).toBe(false);
    expect(card.getAttribute("aria-hidden")).toBeNull();
    expect(card.className).toContain("pointer-events-none");
  }
  draft.forEach((entry) => expect(within(screen.getByRole("list")).getByText(entry.title)).toBeTruthy());

  for (const [progress, count] of [
    [sky.entries[0].at, 1],
    [sky.entries[1].at, 2],
    [sky.entries[2].at, 3],
    [1, 3],
  ] as const) {
    scrollTo(progress);
    expect(entriesShownAt(progress)).toBe(count);
    cards().forEach((card, index) => {
      expect(card.getAttribute("tabindex"), `progress ${progress}, card ${index}`).toBe(index < count ? "0" : "-1");
      expect(card.className.includes("pointer-events-none"), `progress ${progress}, card ${index}`).toBe(index >= count);
    });
  }
  scrollTo(0.01); // back up: the cards leave the Tab order again
  cards().forEach((card) => expect(card.getAttribute("tabindex")).toBe("-1"));
});

test("the track is 400vh with a sticky stage and nothing above it clips (sticky would stop working)", () => {
  render(
    <div>
      <SceneFive reducedMotion={false} />
    </div>,
  );

  expect(track().className).toContain("h-sky-scroll");
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--spacing-sky-scroll:\s*400vh/);
  for (const name of ["sticky", "top-0", "h-screen"]) expect(stage().className).toContain(name);
  for (let el = track().parentElement; el && el !== document.documentElement; el = el.parentElement) {
    expect(el.className, el.tagName).not.toMatch(/overflow-(hidden|auto|scroll|clip)/);
    expect(el.style.overflow, el.tagName).toBe("");
  }
});

test("the three sky photos are in the repo, 2560 px wide, at most 300 KB, lazy, and only the base has an alt", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(skyImages.map((image) => image.src)).toEqual([
    "/story/rooms/room-2-sunset.webp",
    "/story/rooms/room-3-dusk.webp",
    "/story/rooms/room-4-night.webp",
  ]);
  for (const image of skyImages) {
    const path = `public${image.src}`;
    expect(statSync(path).size, path).toBeLessThanOrEqual(300 * 1024);
    const file = readFileSync(path);
    expect(file.toString("ascii", 12, 16)).toBe("VP8 ");
    expect(file.readUInt16LE(26) & 0x3fff, path).toBe(2560);
  }
  const photos = Array.from(stage().querySelectorAll("img"));
  expect(photos).toHaveLength(3);
  for (const photo of photos) {
    expect(photo.getAttribute("loading")).toBe("lazy");
    expect(photo.dataset.priority).toBeUndefined();
  }
  // The same room three times: a screen reader hears it once.
  expect(photos.map((photo) => photo.alt !== "")).toEqual([true, false, false]);
});

test("there is no gradient on any card, badge or button (only the vignette over the photo)", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(document.body.innerHTML).not.toMatch(/bg-gradient|bg-linear|bg-radial|from-|to-\w/);
  expect(stage().querySelector(".vignette")).toBeTruthy();
});

test("with reduced motion: one still night photo, the badge says night, all cards usable, no tween at all", () => {
  setReducedMotion(true);
  render(<SceneFive reducedMotion={true} />);

  expect(gsapMock.timeline).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(track().className).toContain("h-screen");
  expect(track().className).not.toContain("h-sky-scroll");
  const photos = Array.from(stage().querySelectorAll("img"));
  expect(photos).toHaveLength(1);
  expect(photos[0].getAttribute("src")).toBe("/story/rooms/room-4-night.webp");
  expect(photos[0].alt).not.toBe("");
  expect(badge().textContent).toBe("night");
  expect(document.querySelector("[data-entry-outline]")).toBeNull();
  for (const card of cards()) {
    expect(card.getAttribute("tabindex")).toBe("0");
    expect(card.className).not.toContain("pointer-events-none");
  }
  expect(screen.getByText(whereIveBeenQuote)).toBeTruthy();
});

// ---- the long text dialog ----

test("the long texts are in the page (all three, exact), and the dialog starts closed", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(dialog().open).toBe(false);
  for (const entry of draft) {
    expect(dialog().textContent).toContain(entry.long);
  }
  // Only the opened entry is shown inside it.
  const panels = Array.from(dialog().querySelectorAll("[data-entry-panel]")) as HTMLElement[];
  expect(panels.map((panel) => panel.hidden)).toEqual([true, true, true]);
});

test("clicking a card opens the dialog with that card's date, title and long text", () => {
  render(<SceneFive reducedMotion={false} />);
  scrollTo(1);

  fireEvent.click(cards()[1]);

  expect(dialog().open).toBe(true);
  const panels = Array.from(dialog().querySelectorAll("[data-entry-panel]")) as HTMLElement[];
  expect(panels.map((panel) => panel.hidden)).toEqual([true, false, true]);
  const heading = within(panels[1]).getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe(draft[1].title);
  expect(dialog().getAttribute("aria-labelledby")).toBe(heading.id);
  expect(panels[1].textContent).toContain(draft[1].date);
  expect(panels[1].textContent).toContain(draft[1].long);
});

test("the Close button closes it and gives the focus back to the card that opened it", () => {
  render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  const card = cards()[2];
  card.focus();
  fireEvent.click(card);

  fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));

  expect(dialog().open).toBe(false);
  expect(document.activeElement).toBe(card);
  // It can be opened again.
  fireEvent.click(cards()[0]);
  expect(dialog().open).toBe(true);
});

test("when the browser closes it by itself (Esc), the focus still goes back to the card", () => {
  render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  const card = cards()[0];
  fireEvent.click(card);

  // What the browser does on Esc: it closes the dialog and says so.
  act(() => dialog().close());

  expect(document.activeElement).toBe(card);
  expect(dialog().open).toBe(false);
});

test("a click on the dark area around the paper closes it; a click on the paper does not", () => {
  render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  fireEvent.click(cards()[0]);

  fireEvent.click(within(dialog()).getByText(draft[0].long));
  expect(dialog().open).toBe(true);
  fireEvent.click(dialog());
  expect(dialog().open).toBe(false);
});

test("opening the dialog locks the page scroll and closing gives back what was there before", () => {
  // Normal: the page was not locked.
  const { unmount } = render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  fireEvent.click(cards()[0]);
  expect(document.documentElement.style.overflow).toBe("hidden");
  fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));
  expect(document.documentElement.style.overflow).toBe("");
  unmount();

  // The shell had already locked the page (the door is shut): it stays locked.
  document.documentElement.style.overflow = "hidden";
  render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  fireEvent.click(cards()[0]);
  fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));
  expect(document.documentElement.style.overflow).toBe("hidden");
});

test("leaving the page while the dialog is open gives the scroll back", () => {
  document.documentElement.style.overflow = "";
  const { unmount } = render(<SceneFive reducedMotion={false} />);
  scrollTo(1);
  fireEvent.click(cards()[0]);
  expect(document.documentElement.style.overflow).toBe("hidden");

  unmount();

  expect(document.documentElement.style.overflow).toBe("");
});

test("the dialog works with reduced motion too, and uses no animation of its own", () => {
  setReducedMotion(true);
  render(<SceneFive reducedMotion={true} />);

  fireEvent.click(cards()[1]);

  expect(dialog().open).toBe(true);
  expect(dialog().textContent).toContain(draft[1].long);
  expect(dialog().className).not.toMatch(/transition|animate/);
  expect(gsapMock.to).not.toHaveBeenCalled();
});

test("leaving the page reverts what scene 5 made", () => {
  const { unmount } = render(<SceneFive reducedMotion={false} />);

  unmount();

  expect(gsapMock.revert).toHaveBeenCalled();
});

// ---- short windows ----

test("on a short window the column starts higher and the one-line summary is for screen readers only", () => {
  render(<SceneFive reducedMotion={false} />);

  expect(readFileSync("app/globals.css", "utf8")).toMatch(/@custom-variant short \(@media \(max-height: 800px\)\);/);
  const column = screen.getByRole("list").parentElement as HTMLElement;
  expect(column.className).toContain("md:short:top-4");
  expect(column.className).toContain("short:gap-2");
  cards().forEach((card, index) => {
    const line = within(card).getByText(draft[index].line);
    expect(line.className.split(/\s+/)).toContain("short:sr-only");
    // Still in the page for a screen reader: not removed and not aria-hidden.
    expect(line.closest("[aria-hidden='true']")).toBeNull();
  });
});

// ---- tokens ----

test("the new tokens exist: tilts of 1.5 degrees, entry card, badge, entry title, sky track", () => {
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/--tilt-left-md:\s*-1\.5deg/);
  expect(css).toMatch(/--tilt-right-md:\s*1\.5deg/);
  expect(css).toMatch(/@utility tilt-left-md \{\s*rotate: var\(--tilt-left-md\);/);
  expect(css).toMatch(/@utility tilt-right-md \{\s*rotate: var\(--tilt-right-md\);/);
  expect(css).toMatch(/--spacing-entry-w:\s*340px/);
  expect(css).toMatch(/--spacing-entry-h:\s*112px/);
  expect(css).toMatch(/--spacing-badge-w:\s*150px/);
  expect(css).toMatch(/--spacing-badge-h:\s*34px/);
  expect(css).toMatch(/--text-entry-title:\s*28px/);
});

test("every numbered spacing class in scene 5 exists in the theme (the theme has no p-3, w-20, -top-3, ...)", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const defined = new Set([...css.matchAll(/--spacing-(\d+):/g)].map((match) => match[1]));
  for (const file of ["components/story/SceneFive.tsx", "components/story/EntryDialog.tsx"]) {
    const source = readFileSync(file, "utf8");
    const used = [
      ...source.matchAll(/(?:^|[\s"'`:])-?(?:p|px|py|pt|pb|pl|pr|m|mt|mb|ml|mr|mx|my|gap|w|h|top|left|right|bottom|inset|inset-x|inset-y)-(\d+)(?=[\s"'`])/g),
    ].map((match) => match[1]);
    expect(used.length, file).toBeGreaterThan(3);
    for (const number of used) expect(defined.has(number), `${file}: spacing ${number}`).toBe(true);
  }
});

test("no arbitrary values (like w-[13px] or text-[#123]) in scene 5", () => {
  for (const file of ["components/story/SceneFive.tsx", "components/story/EntryDialog.tsx"]) {
    expect(readFileSync(file, "utf8"), file).not.toMatch(/(?:^|[\s"'`:])-?[a-z-]+-\[[^\]]+\]/);
  }
});
