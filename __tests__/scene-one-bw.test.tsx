// Tickets 24 and 25: scene 1, part two. The desk fades to black and white and
// three gray project rooms appear. GSAP is mocked: these tests check what the
// scene asks GSAP to do and what a Visitor can reach, not real scrolling.
import { beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { act, fireEvent, render, within } from "@testing-library/react";
import SceneOne from "@/components/story/SceneOne";
import {
  bwCaptionEase,
  bwFillScale,
  bwGrayLevel,
  bwOffset,
  bwWorld,
  deskPolaroids,
  deskWorld,
  deskZoomScrollTop,
  roomTilt,
  roomTiltFor,
} from "@/components/story/motion";
import {
  backToDeskLabel,
  projectRoomsLabel,
  quietCaption,
  roomLabel,
  roomTapHint,
  storyRooms,
} from "@/content/story";
import { projects } from "@/content/projects";

const gsapMock = vi.hoisted(() => ({
  to: vi.fn(),
  from: vi.fn(),
  set: vi.fn(),
  revert: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(),
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    to: gsapMock.to,
    from: gsapMock.from,
    set: gsapMock.set,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { create: vi.fn() } }));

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

// Which media queries are true. `hover` is a mouse, `wide` is md and up.
let media = { reduced: false, hover: true, wide: true };
beforeEach(() => {
  media = { reduced: false, hover: true, wide: true };
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion")
      ? media.reduced
      : query.includes("hover")
        ? media.hover
        : media.wide,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  window.scrollTo = vi.fn();
  gsapMock.to.mockReset();
  gsapMock.from.mockReset();
  gsapMock.set.mockReset();
  gsapMock.revert.mockReset();
});

const scene = () => render(<SceneOne reducedMotion={false} ownerName="Owner" />);
const stillScene = () => render(<SceneOne reducedMotion={true} ownerName="Owner" />);
const rooms = () => document.querySelector("[data-bw-rooms]") as HTMLElement;
const roomCards = () => Array.from(document.querySelectorAll<HTMLElement>("[data-room-card]"));
const photoOf = (card: HTMLElement) => card.querySelector("img") as HTMLImageElement;
const toCalls = () => gsapMock.to.mock.calls;
const tweenOn = (target: unknown) => toCalls().find((call) => call[0] === target);

// ---- the three rooms ----

test("there are three rooms, named and worded exactly like the content", () => {
  scene();
  const group = within(rooms()).getByRole("group", { name: projectRoomsLabel });
  expect(roomCards()).toHaveLength(3);
  expect(storyRooms.map((room) => room.title)).toEqual(["Portfolio", "AI Hackathon", "CEDT Capstone"]);
  storyRooms.forEach((room, index) => {
    const card = roomCards()[index];
    expect(group.contains(card)).toBe(true);
    expect(card.textContent).toContain(room.title);
    expect(card.textContent).toContain(room.text);
    expect(card.getAttribute("aria-label")).toBe(roomLabel(room, room.href ? "link" : "details"));
    expect(card.getAttribute("aria-label")).toContain(room.title);
    expect(card.getAttribute("aria-label")).not.toContain(":");
  });
});

test("only a project with a link in content/projects.ts is a link; the others are buttons", () => {
  scene();
  const [portfolio, hackathon, capstone] = roomCards();
  const demo = projects.find((project) => project.name === "Personal portfolio")!.links.demo!;
  expect(portfolio.tagName).toBe("A");
  expect(portfolio.getAttribute("href")).toBe(demo);
  expect(portfolio.getAttribute("rel")).toContain("noopener");
  for (const card of [hackathon, capstone]) {
    expect(card.tagName).toBe("BUTTON");
    expect(card.getAttribute("href")).toBeNull();
  }
  // No link is made up: every href in the rooms is one from projects.ts.
  const known = projects.flatMap((project) => Object.values(project.links));
  for (const link of document.querySelectorAll("[data-bw-rooms] a")) {
    expect(known).toContain(link.getAttribute("href"));
  }
});

test("a room's picture is decoration (the label names the project) and is gray at first", () => {
  scene();
  for (const card of roomCards()) {
    expect(photoOf(card).getAttribute("alt")).toBe("");
    expect(photoOf(card).className).toContain("room-gray");
    expect(photoOf(card).className).not.toMatch(/(^|\s)room-color/);
  }
  // The room says what the one line is, for a screen reader.
  for (const card of roomCards()) {
    const line = document.getElementById(card.getAttribute("aria-describedby")!)!;
    expect(storyRooms.map((room) => room.text)).toContain(line.textContent);
  }
});

// ---- hidden until their time, then reachable ----

test("before the rooms appear nothing in them can be reached (inert), then they open", () => {
  scene();
  expect(rooms().hasAttribute("inert")).toBe(true);
  // GSAP hides the back button and each room's wrapper with autoAlpha
  // (visibility too), by `set`: four things, the button first.
  const items = Array.from(document.querySelectorAll("[data-bw-reveal]"));
  expect(items).toHaveLength(4);
  expect(items[0].tagName).toBe("BUTTON");
  expect(document.querySelectorAll("[data-room-item]")).toHaveLength(3);
  const hide = gsapMock.set.mock.calls.find((call) => call[1].autoAlpha !== undefined)!;
  expect(hide[1]).toMatchObject({ autoAlpha: 0, y: bwWorld.rooms.fly });
  expect(hide[0].every((item: unknown, index: number) => item === items[index])).toBe(true);
});

test("the button and the rooms come up one after another with `to` (never `from`), scrubbed by the scroll", () => {
  scene();
  const items = Array.from(document.querySelectorAll("[data-bw-reveal]"));
  const reveal = toCalls().find((call) => call[1].autoAlpha === 1)!;
  expect(reveal[1]).toMatchObject({
    autoAlpha: 1,
    y: 0,
    stagger: bwWorld.rooms.stagger,
    duration: bwWorld.rooms.duration,
  });
  expect(reveal[0].every((item: unknown, index: number) => item === items[index])).toBe(true);
  expect(reveal[1].scrollTrigger.scrub).toBe(bwWorld.scrub);
  expect(gsapMock.from.mock.calls.some((call) => call[1].autoAlpha !== undefined)).toBe(false);
  // The hiding comes before the showing.
  const hideIndex = gsapMock.set.mock.calls.findIndex((call) => call[1].autoAlpha === 0);
  const showIndex = toCalls().findIndex((call) => call[1].autoAlpha === 1);
  expect(gsapMock.set.mock.invocationCallOrder[hideIndex]).toBeLessThan(gsapMock.to.mock.invocationCallOrder[showIndex]);
});

test("the layer opens (no longer inert) once the first room has started to appear", () => {
  let progress = 0;
  gsapMock.to.mockImplementation((_target: unknown, vars: { onUpdate?: () => void; autoAlpha?: number }) => {
    return vars.autoAlpha === 1 ? { progress: () => progress } : undefined;
  });
  scene();
  const reveal = toCalls().find((call) => call[1].autoAlpha === 1)!;
  progress = 0.2;
  act(() => reveal[1].onUpdate());
  expect(rooms().hasAttribute("inert")).toBe(false);
  progress = 0;
  act(() => reveal[1].onUpdate());
  expect(rooms().hasAttribute("inert")).toBe(true);
});

test("the Tab order goes from the back button to the three rooms, in the row's order", () => {
  scene();
  const focusable = Array.from(
    rooms().querySelectorAll<HTMLElement>("a[href], button"),
  );
  expect(focusable.map((el) => el.getAttribute("aria-label") ?? el.textContent)).toEqual([
    backToDeskLabel,
    ...storyRooms.map((room) => roomLabel(room, room.href ? "link" : "details")),
  ]);
});

// ---- the fade to black and white ----

test("the screen grows to fill the stage, scrubbed, from the end of the zoom", () => {
  scene();
  const screenBox = document.querySelector("[data-desk-screen]") as HTMLElement;
  const layer = screenBox.parentElement as HTMLElement;
  const grow = toCalls().find((call) => call[0] === layer && typeof call[1].scale === "function")!;
  expect(grow[1].ease).toBe("none");
  expect(grow[1].scrollTrigger.scrub).toBe(bwWorld.scrub);
  // jsdom measures 0, so nothing to grow: 1, never NaN.
  expect(grow[1].scale()).toBe(1);
  expect(bwFillScale({ width: 1920, height: 1080 }, { width: 1100, height: 730 })).toBeCloseTo(
    (1920 / 1100) * bwWorld.fillMargin,
  );
  expect(bwFillScale({ width: 390, height: 667 }, { width: 0, height: 0 })).toBe(1);
});

test("the grayscale is scrubbed on the two picture layers only, and is none while it is 0", () => {
  scene();
  const camera = document.querySelector("[data-desk-camera]")!.parentElement as HTMLElement;
  const screenLayer = (document.querySelector("[data-desk-screen]") as HTMLElement).parentElement as HTMLElement;
  const gray = toCalls().find((call) => call[1].level === 1)!;
  expect(gray[1].scrollTrigger.scrub).toBe(bwWorld.scrub);
  const grayState = gray[0] as { level: number };

  grayState.level = 0;
  gray[1].onUpdate();
  expect(camera.style.filter).toBe("");
  expect(screenLayer.style.filter).toBe("");
  grayState.level = 0.5;
  gray[1].onUpdate();
  expect(camera.style.filter).toBe("grayscale(0.5)");
  expect(screenLayer.style.filter).toBe("grayscale(0.5)");
  grayState.level = 1;
  gray[1].onUpdate();
  expect(camera.style.filter).toBe("grayscale(1)");
  // The room cards and the rooms layer carry no GSAP filter (their gray is CSS).
  expect(rooms().style.filter).toBe("");
  expect(toCalls().some((call) => call[1].filter !== undefined)).toBe(false);
});

test("on a narrow screen the gray moves in a few jumps, not smoothly", () => {
  media.wide = false;
  scene();
  const camera = document.querySelector("[data-desk-camera]")!.parentElement as HTMLElement;
  const gray = toCalls().find((call) => call[1].level === 1)!;
  (gray[0] as { level: number }).level = 0.3;
  gray[1].onUpdate();
  const steps = bwWorld.coarseSteps;
  expect(camera.style.filter).toBe(`grayscale(${Math.round(0.3 * steps) / steps})`);
  expect(bwGrayLevel(0.3, steps) * steps).toBeCloseTo(Math.round(0.3 * steps));
  expect(bwGrayLevel(0.3)).toBe(0.3);
});

test("the vignette closes in with the gray, from the E4 gradient utility", () => {
  scene();
  const vignette = document.querySelector("[data-bw-vignette]") as HTMLElement;
  expect(vignette.className).toContain("vignette-deep");
  expect(vignette.className).toContain("opacity-0");
  const tween = tweenOn(vignette)!;
  expect(tween[1].opacity).toBe(1);
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/@utility vignette-deep\s*{[^}]*radial-gradient/);
});

test("the subtitle is the quiet line, read at once by a screen reader, typed in by scrub", () => {
  scene();
  const box = document.querySelector("[data-bw-caption]") as HTMLElement;
  expect(box.textContent).toContain(quietCaption);
  expect(quietCaption).toBe("[ the room goes quiet ]");
  expect(within(box).getByText(quietCaption, { selector: ".sr-only" })).toBeTruthy();
  expect(box.className).toContain("opacity-0");
  const fade = tweenOn(box)!;
  expect(fade[1].ease).toBe(bwCaptionEase);
  expect(bwCaptionEase(0)).toBe(0);
  expect(bwCaptionEase(0.5)).toBe(1);
  expect(bwCaptionEase(1)).toBe(0);
  const typing = toCalls().find((call) => call[1].count === quietCaption.length)!;
  const typed = typing[0] as { count: number };
  typed.count = 5;
  typing[1].onUpdate();
  expect(box.querySelector("[aria-hidden='true']:not(.invisible)")!.textContent).toBe(quietCaption.slice(0, 5));
});

test("no sound is played and no iframe or video is used", () => {
  scene();
  expect(document.querySelector("iframe, video, audio")).toBeNull();
  const source = readFileSync("components/story/SceneOne.tsx", "utf8") + readFileSync("components/story/ProjectRoom.tsx", "utf8");
  expect(source).not.toMatch(/<(iframe|video|audio)/);
});

test("the scene uses only set and to (never from) for the new part, and no CSS transition on what GSAP moves", () => {
  scene();
  for (const call of gsapMock.from.mock.calls) {
    // The only `from` calls are the older entrance ones on the card, tape and hints.
    expect(call[1].scrollTrigger?.once).toBe(true);
  }
  const source = readFileSync("components/story/SceneOne.tsx", "utf8");
  expect(source).not.toMatch(/transition-(all|transform|opacity)/);
  // Nothing GSAP controls here carries a transition: the room wrappers are bare.
  for (const item of document.querySelectorAll("[data-bw-reveal]")) {
    expect(item.className).not.toContain("transition");
  }
  // The code given to GSAP never reads a ref (the elements are taken first).
  const effect = source.slice(source.indexOf("// ---- The black and white world ----"), source.indexOf("// The entrance: plays once"));
  const afterCapture = effect.slice(effect.indexOf("const narrow"));
  expect(afterCapture).not.toMatch(/Ref\.current/);
});

// ---- colour comes back (ticket 25) ----

test("pointing and keyboard focus give a room its colour by CSS, on the picture only", () => {
  scene();
  for (const card of roomCards()) {
    expect(photoOf(card).className).toContain("group-hover:room-color");
    expect(photoOf(card).className).toContain("group-focus-visible:room-color");
    expect(photoOf(card).className).toContain("transition-tint");
    expect(card.className).toContain("group");
    // The text is not filtered: ink on paper.
    expect(card.className).not.toContain("room-gray");
    expect(card.className).toContain("bg-paper");
  }
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(/@utility room-gray\s*{\s*filter:\s*grayscale\(var\(--grayscale-full\)\)/);
  expect(css).toMatch(/@utility room-color\s*{\s*filter:\s*grayscale\(0\)/);
  expect(css).toMatch(/@utility transition-tint\s*{\s*transition-property:\s*filter;/);
});

test("on a touch screen the first tap gives the colour back and does not open the link; the second opens it", () => {
  media.hover = false;
  scene();
  const [portfolio, hackathon] = roomCards();
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  // fireEvent returns false when the click was cancelled (preventDefault).
  expect(fireEvent.click(portfolio)).toBe(false);
  expect(photoOf(portfolio).className).toMatch(/(^|\s)room-color/);
  expect(photoOf(portfolio).className).not.toContain("room-gray");
  expect(within(portfolio).getByText(roomTapHint)).toBeTruthy();
  expect(fireEvent.click(portfolio)).toBe(true); // now the browser follows the link

  // Tapping another room moves the colour to it (one at a time).
  fireEvent.click(hackathon);
  expect(photoOf(hackathon).className).toMatch(/(^|\s)room-color/);
  expect(photoOf(portfolio).className).toContain("room-gray");
  expect(portfolio.textContent).not.toContain(roomTapHint);
});

test("with a mouse the first click on a link opens it at once", () => {
  scene();
  expect(fireEvent.click(roomCards()[0])).toBe(true);
});

test("a room without a link is a button that opens its details (the dialog has its own tests)", () => {
  scene();
  const hackathon = roomCards()[1];
  expect(hackathon.getAttribute("aria-pressed")).toBeNull();
  expect(hackathon.getAttribute("aria-label")).toBe(roomLabel({ title: "AI Hackathon" }, "details"));
});

// ---- tilt toward the mouse ----

test("a mouse on a desktop tilts the card a little; touch and a pen do not", () => {
  scene();
  const card = roomCards()[1];
  card.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
  fireEvent.pointerMove(card, { pointerType: "touch", clientX: 100, clientY: 0 });
  expect(card.style.transform).toBe("");
  fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 100, clientY: 0 });
  expect(card.style.transform).toContain(`rotateY(${roomTilt.max}deg)`);
  expect(card.style.transform).toContain(`rotateX(${roomTilt.max}deg)`);
  fireEvent.pointerLeave(card);
  expect(card.style.transform).toBe("");
  // A window that cannot hover: no tilt.
  media.hover = false;
  fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 100, clientY: 0 });
  expect(card.style.transform).toBe("");
});

test("the tilt is small, symmetrical and never beyond the maximum", () => {
  expect(roomTiltFor(0.5, 0.5)).toEqual({ rotationY: 0, rotationX: -0 });
  expect(roomTiltFor(1, 1).rotationY).toBe(roomTilt.max);
  expect(roomTiltFor(-5, 9).rotationY).toBe(-roomTilt.max);
  expect(roomTiltFor(9, -5).rotationX).toBe(roomTilt.max);
  expect(roomTilt.max).toBeLessThanOrEqual(6);
});

// ---- back to the desk ----

test("back to the desk scrolls smoothly to where the zoom into the laptop is done", () => {
  scene();
  const track = document.querySelector("[data-desk-track]") as HTMLElement;
  track.getBoundingClientRect = () => ({ top: -1200 }) as DOMRect;
  Object.defineProperty(track, "offsetHeight", { configurable: true, value: 5000 });
  Object.defineProperty(window, "scrollY", { configurable: true, value: 3000 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 1000 });
  fireEvent.click(within(rooms()).getByRole("button", { name: backToDeskLabel }));
  expect(window.scrollTo).toHaveBeenCalledWith({
    top: 1800 + Math.round(deskPolaroids.at * 4000),
    behavior: "smooth",
  });
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
});

test("back to the desk is a real button with a 48 px target and an arrow icon", () => {
  scene();
  const button = within(rooms()).getByRole("button", { name: backToDeskLabel });
  expect(button.className).toContain("h-12");
  expect(button.className).toContain("min-w-12");
  expect(button.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
});

test("the scroll position is worked out from the named numbers, not from fixed px", () => {
  expect(deskZoomScrollTop({ trackTop: 100, trackHeight: 5000, viewport: 1000 })).toBe(
    100 + Math.round(deskPolaroids.at * 4000),
  );
  expect(deskZoomScrollTop({ trackTop: 0, trackHeight: 500, viewport: 1000 })).toBe(0);
  expect(bwOffset(0.5, 4000, 1000)).toBe(1500);
});

// ---- reduced motion ----

test("with reduced motion nothing is animated, the rooms are open and still gray, and the colour still comes on a tap", () => {
  media.reduced = true;
  media.hover = false;
  stillScene();
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(document.querySelector("[data-bw-still]")).toBeTruthy();
  expect(document.querySelector("[data-bw-caption]")).toBeNull();
  expect(document.querySelector("[data-bw-vignette]")).toBeNull();
  expect(rooms().hasAttribute("inert")).toBe(false);
  expect(roomCards()).toHaveLength(3);
  for (const card of roomCards()) expect(photoOf(card).className).toContain("room-gray");
  expect(fireEvent.click(roomCards()[0])).toBe(false);
  expect(photoOf(roomCards()[0]).className).toMatch(/(^|\s)room-color/);
});

test("with reduced motion there is no tilt, and back to the desk jumps at once to the still screen", () => {
  media.reduced = true;
  stillScene();
  const card = roomCards()[1];
  card.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
  fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 100, clientY: 0 });
  expect(card.style.transform).toBe("");

  const still = document.querySelector("[data-desk-still]") as HTMLElement;
  still.getBoundingClientRect = () => ({ top: 400 }) as DOMRect;
  fireEvent.click(within(rooms()).getByRole("button", { name: backToDeskLabel }));
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 400, behavior: "instant" });
});

// ---- the heights ----

test("the scene is 800vh tall, made of the desk part (500vh) and the new part (300vh + one screen)", () => {
  scene();
  const css = readFileSync("app/globals.css", "utf8");
  expect(css).toMatch(new RegExp(`--spacing-desk-scroll:\\s*${deskWorld.deskVh * 100}vh`));
  expect(css).toMatch(new RegExp(`--spacing-desk-world-scroll:\\s*${(deskWorld.deskVh + deskWorld.worldVh) * 100}vh`));
  expect(css).toMatch(new RegExp(`--spacing-bw-scroll:\\s*${(deskWorld.worldVh + 1) * 100}vh`));
  const world = document.querySelector("[data-desk-world]") as HTMLElement;
  expect(world.className).toContain("h-desk-world-scroll");
  expect(document.querySelector("[data-desk-track]")!.className).toContain("h-desk-scroll");
  expect(document.querySelector("[data-bw-track]")!.className).toContain("h-bw-scroll");
  // The stage is the only sticky layer, and it is a child of the tall box.
  const stage = document.querySelector("[data-desk-stage]") as HTMLElement;
  expect(stage.parentElement).toBe(world);
  expect(stage.className).toContain("sticky");
});

test("the steps of the new part follow each other and stay inside 0 to 1", () => {
  const { caption, fill, gray, screenOut, rooms: roomsRange } = bwWorld;
  for (const [from, to] of [
    [caption.at, caption.typed],
    [caption.typed, caption.out],
    [fill.from, fill.to],
    [gray.from, gray.to],
    [screenOut.from, screenOut.to],
    [roomsRange.from, roomsRange.to],
  ]) {
    expect(from).toBeGreaterThanOrEqual(0);
    expect(to).toBeLessThanOrEqual(1);
    expect(to).toBeGreaterThan(from);
  }
  // The room is fully gray before the paper screen goes, and the rooms come
  // after the paper has gone.
  expect(gray.to).toBeLessThanOrEqual(screenOut.from + 0.05);
  expect(roomsRange.from).toBeGreaterThanOrEqual(screenOut.to);
  expect(roomsRange.to).toBeLessThan(1); // a rest at the end
});

test("the new part uses only tokens: no arbitrary value in the new components", () => {
  for (const file of ["components/story/ProjectRoom.tsx", "components/story/ProjectRooms.tsx"]) {
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/(?:className|Class)[^\n]*\[[^\]\n]*(px|rem|vh|vw|#)[^\]\n]*\]/);
    expect(source).not.toMatch(/bg-gradient|bg-linear|bg-radial/);
  }
});

// Ticket 24 to 26 follow-up: on a phone the chapter tabs (fixed at the right edge,
// up to 70 - 20 = 50 px out for the current one) covered the right edge of the
// room card and the edge of the next one. The swipe row keeps 64 px free at its
// right end and snaps the card inside the free part. Worked out from the tokens.
test("on a phone the swipe row of rooms keeps its cards clear of the chapter tabs", () => {
  const row = readFileSync("components/story/ProjectRooms.tsx", "utf8").match(/aria-label=\{projectRoomsLabel\}\s*className="([^"]+)"/)![1];
  expect(row).toContain("pr-16");
  expect(row).toContain("scroll-pr-16");
  // pl-2 (8 px) is the biggest step of the scale that clears a 360 px phone (pl-4 left it 6 px short).
  expect(row).toContain("pl-2");
  expect(row).toContain("scroll-pl-2");
  const leftPad = 8;
  // md and up has its own grid, with its own padding.
  expect(row).toContain("md:px-8");
  const css = readFileSync("app/globals.css", "utf8");
  const tabWidth = Number(css.match(/--spacing-tab-w:\s*(\d+)px/)![1]);
  const activeHidden = Number(css.match(/--spacing-tab-hidden-active:\s*(\d+)px/)![1]);
  const roomWidth = Number(css.match(/--spacing-room-w:\s*(\d+)px/)![1]);
  const tabOut = tabWidth - activeHidden; // the most a tab sticks out
  for (const width of [360, 390, 412, 430, 480]) {
    // The snap area runs from 8 px to (width - 64); the card is centred in it.
    const area = width - 64 - leftPad;
    const left = leftPad + Math.max(0, (area - roomWidth) / 2);
    expect(left + roomWidth, `${width}`).toBeLessThanOrEqual(width - tabOut);
  }
  // 360 px: the card ends at 308, the current tab starts at 310.
  expect(360 - tabOut - (leftPad + roomWidth)).toBe(2);
});
