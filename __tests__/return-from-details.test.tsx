// Coming back from the details page always starts the story from the very first
// screen. Strict Mode, real GSAP, fake timers.
import { StrictMode, forwardRef, type Ref } from "react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import StoryShell from "@/components/story/StoryShell";
import Details from "@/app/details/page";
import { loaderQuote, backToStory, openDoorLabel, loaderImageAlt } from "@/content/story";

const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));
const reload = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/story/returning", async (importActual) => ({
  ...(await importActual<typeof import("@/components/story/returning")>()),
  reloadPage: reload,
}));
vi.mock("next/image", () => ({
  default: forwardRef(function MockImage(
    props: { src: string; alt: string; className?: string; onLoad?: () => void; onError?: () => void },
    ref: Ref<HTMLImageElement>,
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src={props.src} alt={props.alt} className={props.className} onLoad={props.onLoad} onError={props.onError} />
    );
  }),
}));

const html = document.documentElement;
const key = "story-left-for-details";
const mount = () =>
  render(
    <StrictMode>
      <StoryShell />
    </StrictMode>,
  );
const seconds = (n: number) =>
  act(() => {
    gsap.globalTimeline.totalTime(gsap.globalTimeline.totalTime() + n);
    vi.advanceTimersByTime(n * 1000);
  });

beforeEach(() => {
  vi.useFakeTimers();
  router.push.mockClear();
  reload.mockClear();
  sessionStorage.clear();
  html.style.overflow = "";
  window.scrollTo = vi.fn();
  window.history.replaceState(null, "", "/");
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? false : true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("leaving for the details page leaves a note, and the way out is the only thing that writes it", () => {
  mount();
  expect(sessionStorage.getItem(key)).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /skip the tour/i }));
  seconds(5.1);
  expect(router.push).toHaveBeenCalledWith("/details");
  expect(sessionStorage.getItem(key)).toBe("1");
});

test("back with a restored scroll place (the end of scene 6): top, locked, door shut, no overlay, note used up", () => {
  // The browser or the router put the old place back, and a hash is still there.
  sessionStorage.setItem(key, "1");
  Object.defineProperty(window, "scrollY", { value: 9000, configurable: true });
  window.history.replaceState({ next: "state" }, "", "/#scene-6");
  mount();
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(window.location.hash).toBe("");
  expect(window.history.state).toEqual({ next: "state" }); // the router's own state is kept
  expect(history.scrollRestoration).toBe("manual");
  // It starts the whole cycle again: locked, the door shut, no tabs yet, no overlay.
  expect(html.style.overflow).toBe("hidden");
  expect(screen.getByText(loaderQuote)).toBeTruthy();
  expect(screen.queryByRole("navigation", { name: "Chapters" })).toBeNull();
  expect(document.querySelector("[data-leave-overlay]")).toBeNull();
  expect(sessionStorage.getItem(key)).toBeNull();
  // The router may put the old place back a moment later: it goes to the top again.
  (window.scrollTo as ReturnType<typeof vi.fn>).mockClear();
  seconds(0.1);
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

test("without the note a page that opens half way down is still not locked (a reload keeps its place)", () => {
  Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
  mount();
  expect(html.style.overflow).not.toBe("hidden");
});

test("the door opens again and the skip works a second time (nothing once-only is left)", () => {
  sessionStorage.setItem(key, "1");
  const first = mount();
  fireEvent.load(screen.getByRole("img", { name: loaderImageAlt }));
  expect(screen.getByRole("button", { name: openDoorLabel })).toBeTruthy();
  first.unmount();
  expect(html.style.overflow).toBe("");

  // Round two: leave again, with the effect.
  mount();
  fireEvent.click(screen.getByRole("link", { name: /skip the tour/i }));
  expect(document.querySelectorAll("[data-leave-overlay]")).toHaveLength(1);
  seconds(5.1);
  expect(router.push).toHaveBeenCalledTimes(1);
});

test("a page shown again from the back/forward cache is reset: top, a note, and a reload (not for a normal pageshow)", () => {
  mount();
  const normal = new Event("pageshow") as PageTransitionEvent;
  Object.defineProperty(normal, "persisted", { value: false });
  act(() => void window.dispatchEvent(normal));
  expect(reload).not.toHaveBeenCalled();

  const cached = new Event("pageshow") as PageTransitionEvent;
  Object.defineProperty(cached, "persisted", { value: true });
  act(() => void window.dispatchEvent(cached));
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(reload).toHaveBeenCalledTimes(1);
  // The reloaded page is treated as a fresh visit, not a restored place.
  expect(sessionStorage.getItem(key)).toBe("1");
});

test("unmounting puts the browser's scroll restoration back and removes the listeners", () => {
  history.scrollRestoration = "auto";
  const removed = vi.spyOn(window, "removeEventListener");
  const view = mount();
  expect(history.scrollRestoration).toBe("manual");
  view.unmount();
  expect(history.scrollRestoration).toBe("auto");
  expect(removed.mock.calls.some((call) => call[0] === "pageshow")).toBe(true);
  vi.restoreAllMocks();
});

test("the details page has a plain link to / (a full load) with a clear name, and no router.back", () => {
  render(<Details />);
  const link = screen.getByRole("link", { name: backToStory.ariaLabel });
  expect(link.getAttribute("href")).toBe("/");
  expect(link.textContent).toBe(backToStory.label);
  expect(backToStory.ariaLabel).toContain(backToStory.label);
  expect(backToStory.ariaLabel).not.toContain(":");
  const source = readFileSync("app/details/page.tsx", "utf8");
  expect(source).not.toMatch(/router\.back|history\.back|from "next\/link"/);
});

test("only the story page changes the scroll restoration (the other pages do not)", () => {
  for (const path of ["app/privacy/page.tsx", "app/styleguide/page.tsx", "app/details/page.tsx"]) {
    expect(readFileSync(path, "utf8"), path).not.toMatch(/scrollRestoration|sessionStorage/);
  }
});
