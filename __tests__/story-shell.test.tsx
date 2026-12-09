// Seam C: render the story shell with GSAP mocked and check what a Visitor
// sees and what the shell asks GSAP to do. No real scrolling or animation.
import { beforeEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import StoryShell from "@/components/story/StoryShell";
import { chapters } from "@/components/story/chapters";
import { comingSoon, stillCards } from "@/content/story";

// vi.hoisted makes these fakes available inside vi.mock, which runs first.
const gsapMock = vi.hoisted(() => ({
  revert: vi.fn(),
  create: vi.fn(),
  registerPlugin: vi.fn(),
  to: vi.fn(),
  from: vi.fn(),
  timeline: vi.fn(),
}));

vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: gsapMock.registerPlugin,
    // Run the callback like the real one, and hand back a revert function.
    context: (callback: () => void) => {
      callback();
      return { revert: gsapMock.revert };
    },
    to: gsapMock.to,
    from: gsapMock.from,
    timeline: gsapMock.timeline,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: gsapMock.create },
}));

// jsdom has no matchMedia, so each test sets what the Visitor "prefers".
function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
}

beforeEach(() => {
  gsapMock.revert.mockClear();
  gsapMock.create.mockClear();
  gsapMock.to.mockClear();
  gsapMock.from.mockClear();
  gsapMock.timeline.mockClear();
  setReducedMotion(false);
});

test("the story has one scene per chapter, in order, named by chapter", () => {
  render(<StoryShell />);

  const scenes = screen.getAllByRole("region");
  expect(scenes.map((scene) => scene.getAttribute("aria-label"))).toEqual(
    chapters.map((chapter) => chapter.name),
  );
  expect(scenes.map((scene) => scene.id)).toEqual(
    chapters.map((chapter) => chapter.id),
  );
});

test("chapters 02, 03 and 04 each show a still card: name, quote and coming soon", () => {
  render(<StoryShell />);

  expect(stillCards.map((card) => card.id)).toEqual([
    "scene-2",
    "scene-3",
    "scene-4",
  ]);
  for (const card of stillCards) {
    const scene = document.getElementById(card.id) as HTMLElement;
    // The card name is the chapter name, so the tab and the card agree.
    const chapter = chapters.find((item) => item.id === card.id);
    expect(card.title).toBe(chapter?.name);
    expect(
      within(scene).getByRole("heading", { level: 2 }).textContent,
    ).toBe(card.title);
    expect(within(scene).getByText(card.quote)).toBeTruthy();
    expect(within(scene).getByText(comingSoon)).toBeTruthy();
  }
});

test("the still cards hold no placeholder and no text from the Owner's TODO list", () => {
  render(<StoryShell />);

  const text = document.body.textContent ?? "";
  expect(text).not.toContain("[[TODO");
});

test("a skip the tour link leads to /skip", () => {
  render(<StoryShell />);

  const link = screen.getByRole("link", { name: /skip the tour/i });
  expect(link.getAttribute("href")).toBe("/skip");
});

test("no sound button is shown in round 1", () => {
  render(<StoryShell />);

  expect(screen.queryByRole("button", { name: /sound/i })).toBeNull();
});

test("with normal motion, the shell knows motion is allowed and watches every scene", () => {
  render(<StoryShell />);

  expect(
    document.querySelector("[data-reduced-motion]")?.getAttribute("data-reduced-motion"),
  ).toBe("false");
  // One trigger per scene (current chapter) and one for the progress line.
  expect(gsapMock.create).toHaveBeenCalledTimes(chapters.length + 1);
});

test("with reduced motion, the shell says so and starts no animation", () => {
  setReducedMotion(true);
  render(<StoryShell />);

  expect(
    document.querySelector("[data-reduced-motion]")?.getAttribute("data-reduced-motion"),
  ).toBe("true");
  expect(gsapMock.to).not.toHaveBeenCalled();
  expect(gsapMock.from).not.toHaveBeenCalled();
  expect(gsapMock.timeline).not.toHaveBeenCalled();
  // Every scene's content is still on the page.
  expect(screen.getAllByRole("region")).toHaveLength(chapters.length);
});

// Pretend the Visitor scrolled so that scene `index` is on screen: call the
// onToggle that the shell gave to ScrollTrigger for that scene.
function scrollToScene(index: number) {
  const config = gsapMock.create.mock.calls
    .map((call) => call[0])
    .filter((c) => c.onToggle)[index];
  act(() => config.onToggle({ isActive: true }));
}

test("the chapter nav has seven tabs named by chapter, and marks the current one", () => {
  render(<StoryShell />);

  const nav = screen.getByRole("navigation", { name: "Chapters" });
  const tabs = within(nav).getAllByRole("button");
  expect(tabs.map((tab) => tab.getAttribute("aria-label"))).toEqual(
    chapters.map((chapter) => `${chapter.number} ${chapter.name}`),
  );
  expect(tabs.map((tab) => tab.textContent)).toEqual(
    chapters.map((chapter) => chapter.number),
  );

  // First tab is current at the start; exactly one tab is current.
  expect(tabs[0].getAttribute("aria-current")).toBe("step");
  expect(tabs.filter((tab) => tab.hasAttribute("aria-current"))).toHaveLength(1);

  scrollToScene(5);
  expect(tabs[5].getAttribute("aria-current")).toBe("step");
  expect(tabs[0].hasAttribute("aria-current")).toBe(false);
});

test("clicking a tab scrolls its scene into view, gliding when motion is allowed", () => {
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  render(<StoryShell />);

  fireEvent.click(screen.getByRole("button", { name: "03 What I'm into" }));

  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
});

test("with reduced motion, clicking a tab jumps at once instead of gliding", () => {
  setReducedMotion(true);
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  render(<StoryShell />);

  fireEvent.click(screen.getByRole("button", { name: "04 How I work" }));

  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto" });
});

test("tabs can be used with the keyboard: they are real buttons in the tab order", () => {
  render(<StoryShell />);

  const nav = screen.getByRole("navigation", { name: "Chapters" });
  for (const tab of within(nav).getAllByRole("button")) {
    expect(tab.tagName).toBe("BUTTON");
    expect(tab.getAttribute("tabindex")).toBeNull();
  }
});

test("the progress line grows with the scroll", () => {
  const { container } = render(<StoryShell />);
  const line = container.querySelector("[aria-hidden='true']") as HTMLElement;

  const config = gsapMock.create.mock.calls
    .map((call) => call[0])
    .find((c) => c.onUpdate);
  act(() => config.onUpdate({ progress: 0.5 }));

  expect(line.style.getPropertyValue("scale")).toBe("0.5 1");
});

test("leaving the page reverts everything GSAP made", () => {
  const { unmount } = render(<StoryShell />);
  expect(gsapMock.revert).not.toHaveBeenCalled();

  unmount();
  expect(gsapMock.revert).toHaveBeenCalledTimes(1);
});

test("ScrollTrigger is registered once, however many times setup is called", async () => {
  // A fresh copy of the module, so its "already registered" flag starts empty.
  vi.resetModules();
  const { setupGsap } = await import("@/components/story/gsap-setup");
  gsapMock.registerPlugin.mockClear();

  setupGsap();
  setupGsap();

  expect(gsapMock.registerPlugin).toHaveBeenCalledTimes(1);
});
