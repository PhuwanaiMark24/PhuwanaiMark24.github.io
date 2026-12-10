// Ticket 26: the details dialog of a project room. GSAP is mocked here; the
// real-GSAP cleanup is in room-dialog-cleanup.test.tsx.
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { act, fireEvent, render, within } from "@testing-library/react";
import ProjectRooms from "@/components/story/ProjectRooms";
import { roomDialog } from "@/components/story/motion";
import { closeLabel, roomLabel, roomTapHint, storyRooms, timeline, viewCodeLabel } from "@/content/story";
import { codeUrls } from "@/content/projects";

const gsapMock = vi.hoisted(() => ({ to: vi.fn(), set: vi.fn(), revert: vi.fn() }));
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(),
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    to: gsapMock.to,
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

let hover = true;
beforeEach(() => {
  hover = true;
  gsapMock.to.mockReset();
  gsapMock.set.mockReset();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("hover") ? hover : false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

const show = (props: { reducedMotion?: boolean; rooms?: typeof storyRooms } = {}) =>
  render(<ProjectRooms open reducedMotion={props.reducedMotion ?? false} onBack={() => {}} rooms={props.rooms} />);
const cards = () => Array.from(document.querySelectorAll<HTMLElement>("[data-room-card]"));
const dialog = () => document.querySelector("dialog") as HTMLDialogElement;
const [portfolioRoom, hackathonRoom, capstoneRoom] = storyRooms;

test("every room is a details button, Portfolio too", () => {
  show();
  for (const index of [0, 1, 2]) {
    expect(cards()[index].tagName).toBe("BUTTON");
    expect(cards()[index].getAttribute("aria-label")).toBe(roomLabel(storyRooms[index], "details"));
    expect(cards()[index].getAttribute("aria-label")).not.toContain(":");
    expect(cards()[index].getAttribute("aria-describedby")).toBeTruthy();
  }
});

test("the long text is the timeline's, from one source, not typed again", () => {
  expect(hackathonRoom.long).toBe(timeline.find((entry) => entry.title === "AI Hackathon")!.long);
  expect(capstoneRoom.long).toBe(timeline.find((entry) => entry.title === "CEDT Solution Capstone")!.long);
  expect(portfolioRoom.long).toBe(timeline.find((entry) => entry.title === "Website (this portfolio)")!.long);
  expect(hackathonRoom.long.length).toBeGreaterThan(hackathonRoom.text.length);
});

test("a click opens the dialog with the name, the colour picture and the content's long text; Close shuts it", () => {
  show();
  expect(dialog().hasAttribute("open")).toBe(false);
  fireEvent.click(cards()[1]);
  expect(dialog().hasAttribute("open")).toBe(true);
  const inside = within(dialog());
  expect(inside.getByRole("heading", { name: hackathonRoom.title })).toBeTruthy();
  expect(inside.getByText(hackathonRoom.long)).toBeTruthy();
  const picture = dialog().querySelector("img")!;
  expect(picture.getAttribute("src")).toBe(hackathonRoom.image.src);
  expect(picture.className).not.toContain("room-gray"); // in colour
  expect(picture.className).toContain("border-ink/20"); // thin border, like the gallery
  expect(dialog().querySelector("[data-room-dialog]")!.className).toContain("bg-paper");
  expect(dialog().className).toContain("bg-transparent"); // no dark box
  // The close button is the first thing to tab to, so it takes the focus.
  expect(dialog().querySelector("button")!.getAttribute("aria-label")).toBe(closeLabel);
  fireEvent.click(inside.getByRole("button", { name: closeLabel }));
  expect(dialog().hasAttribute("open")).toBe(false);
});

test("Esc (the dialog's close event) and a click on the padding close it too", () => {
  show();
  fireEvent.click(cards()[2]);
  expect(dialog().hasAttribute("open")).toBe(true);
  fireEvent.click(dialog());
  expect(dialog().hasAttribute("open")).toBe(false);
  fireEvent.click(cards()[2]);
  act(() => {
    dialog().dispatchEvent(new Event("close"));
  });
  expect(within(dialog()).queryByText(capstoneRoom.long)).toBeNull(); // the body is gone
});

const hackathonUrl = "https://github.com/PhuwanaiMark24/AI-Hackathon-Route-Optimization-2026";
const capstoneUrl = "https://github.com/PhuwanaiMark24/cedt-capstone-frontend";
const portfolioUrl = "https://github.com/PhuwanaiMark24/PhuwanaiMark24.github.io";

test("the three rooms have a description and their exact GitHub link, opened in a new tab", () => {
  expect(codeUrls["Portfolio"]).toBe(portfolioUrl);
  expect(codeUrls["AI Hackathon"]).toBe(hackathonUrl);
  expect(codeUrls["CEDT Capstone"]).toBe(capstoneUrl);
  show();
  for (const [index, url] of [[0, portfolioUrl], [1, hackathonUrl], [2, capstoneUrl]] as const) {
    fireEvent.click(cards()[index]);
    expect(storyRooms[index].long.trim().length).toBeGreaterThan(0);
    expect(within(dialog()).getByText(storyRooms[index].long)).toBeTruthy();
    const links = dialog().querySelectorAll("a");
    expect(links).toHaveLength(1);
    const link = links[0];
    expect(link.getAttribute("href")).toBe(url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.getAttribute("aria-label")).toContain(viewCodeLabel);
    expect(link.textContent).toBe(viewCodeLabel);
    expect(link.className).toContain("min-h-12"); // 48px, at least 44px to press
    expect(link.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
    // Same layout in both: picture, long text, then the link row last.
    const paper = dialog().querySelector("[data-room-dialog]")!;
    expect(paper.querySelector("img")).toBeTruthy();
    expect(paper.lastElementChild).toBe(link);
    fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));
  }
});

test("no web text has a colon, a repo description or a test team name", () => {
  const texts = [...storyRooms.flatMap((room) => [room.long, room.text, room.title]), viewCodeLabel];
  for (const text of texts) {
    expect(text).not.toContain(":");
    expect(text).not.toMatch(/เท่สเทส|ทดสอบ/);
  }
  show();
  for (const index of [0, 1, 2]) {
    fireEvent.click(cards()[index]);
    expect(dialog().textContent).not.toMatch(/เท่สเทส|ทดสอบ|:/);
    fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));
  }
});

test("a room without a code address shows no link at all", () => {
  const rooms = storyRooms.map((room, index) => (index === 1 ? { ...room, codeUrl: undefined } : room));
  show({ rooms });
  fireEvent.click(cards()[1]);
  expect(dialog().querySelector("a")).toBeNull();
});

test("on a touch screen the first tap gives the colour back, the second opens the details", () => {
  hover = false;
  show();
  fireEvent.click(cards()[1]);
  expect(dialog().hasAttribute("open")).toBe(false);
  expect(cards()[1].querySelector("img")!.className).toMatch(/(^|\s)room-color/);
  expect(within(cards()[1]).getByText(roomTapHint)).toBeTruthy();
  fireEvent.click(cards()[1]);
  expect(dialog().hasAttribute("open")).toBe(true);
});

test("the paper rises and fades in with set then to, from the named numbers", () => {
  show();
  fireEvent.click(cards()[1]);
  expect(gsapMock.set).toHaveBeenCalledWith(expect.anything(), { autoAlpha: 0, y: roomDialog.fly });
  expect(gsapMock.to).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ autoAlpha: 1, y: 0, duration: roomDialog.duration }),
  );
  expect(gsapMock.set.mock.invocationCallOrder[0]).toBeLessThan(gsapMock.to.mock.invocationCallOrder[0]);
  // The close button takes the focus once the paper is visible (autoAlpha 0 hides it from the browser before).
  const vars = gsapMock.to.mock.calls[0][1] as { onUpdate: () => void };
  act(() => vars.onUpdate());
  expect(document.activeElement).toBe(within(dialog()).getByRole("button", { name: closeLabel }));
  // Closing reverts it.
  fireEvent.click(within(dialog()).getByRole("button", { name: closeLabel }));
  expect(gsapMock.revert).toHaveBeenCalled();
});

test("with reduced motion it opens at once, with no tween", () => {
  show({ reducedMotion: true });
  fireEvent.click(cards()[1]);
  expect(dialog().hasAttribute("open")).toBe(true);
  expect(gsapMock.set).not.toHaveBeenCalled();
  expect(gsapMock.to).not.toHaveBeenCalled();
});

test("the dialog fits a short window: the picture is capped and the dialog scrolls", () => {
  show();
  fireEvent.click(cards()[1]);
  expect(dialog().className).toContain("overflow-y-auto");
  expect(dialog().className).toContain("max-h-dvh");
  expect(dialog().querySelector("img")!.className).toContain("max-h-room-photo-h");
  expect(readFileSync("app/globals.css", "utf8")).toMatch(/--spacing-room-photo-h:\s*40dvh/);
});
