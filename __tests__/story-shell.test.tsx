// Seam C: render the story shell with GSAP mocked and check what a Visitor
// sees and what the shell asks GSAP to do. No real scrolling or animation.
import { beforeEach, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import StoryShell from "@/components/story/StoryShell";
import { chapters } from "@/components/story/chapters";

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
  expect(gsapMock.create).toHaveBeenCalledTimes(chapters.length);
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
