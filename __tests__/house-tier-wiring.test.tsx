// The hook, the fallback and the loader. No real WebGL: detectWebGL is mocked.
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";

const { webgl, canvasLoaded } = vi.hoisted(() => ({
  webgl: { value: true },
  canvasLoaded: { value: false },
}));

vi.mock("@/components/house/readCapabilities", async (importActual) => {
  const actual =
    await importActual<typeof import("@/components/house/readCapabilities")>();
  return { ...actual, detectWebGL: () => webgl.value };
});

// The real Canvas cannot run in jsdom. This stand-in records that it was loaded.
vi.mock("@/components/house/HouseCanvas", () => {
  canvasLoaded.value = true;
  return {
    default: ({ tier }: { tier: string }) => (
      <div data-testid="canvas" data-tier={tier} />
    ),
  };
});

import HouseCanvasLoader from "@/components/house/HouseCanvasLoader";
import HouseFallback from "@/components/house/HouseFallback";
import { useHouseTier } from "@/components/house/useHouseTier";

// A fake matchMedia whose "reduce motion" answer can change, like the system setting.
let reduced = false;
let listeners: Array<() => void> = [];
const addEventListener = vi.fn((_type: string, fn: () => void) => {
  listeners.push(fn);
});
const removeEventListener = vi.fn((_type: string, fn: () => void) => {
  listeners = listeners.filter((item) => item !== fn);
});

function setReduced(value: boolean) {
  reduced = value;
  act(() => listeners.forEach((fn) => fn()));
}

beforeEach(() => {
  reduced = false;
  listeners = [];
  webgl.value = true;
  canvasLoaded.value = false;
  addEventListener.mockClear();
  removeEventListener.mockClear();
  window.matchMedia = vi.fn(() => ({
    get matches() {
      return reduced;
    },
    addEventListener,
    removeEventListener,
  })) as unknown as typeof window.matchMedia;
  // A strong desktop, whatever machine runs the tests.
  vi.spyOn(navigator, "hardwareConcurrency", "get").mockReturnValue(8);
  vi.spyOn(window.screen, "width", "get").mockReturnValue(1440);
  vi.spyOn(window.screen, "height", "get").mockReturnValue(900);
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("the hook gives high on a strong desktop", () => {
  const { result } = renderHook(() => useHouseTier());
  expect(result.current).toBe("high");
});

test("the hook gives none without WebGL", () => {
  webgl.value = false;
  const { result } = renderHook(() => useHouseTier());
  expect(result.current).toBe("none");
});

test("the hook follows a change of the reduced motion setting", () => {
  const { result } = renderHook(() => useHouseTier());
  expect(result.current).toBe("high");
  setReduced(true);
  expect(result.current).toBe("none");
  setReduced(false);
  expect(result.current).toBe("high");
});

test("the hook removes its listener when the component goes away", () => {
  const { unmount } = renderHook(() => useHouseTier());
  expect(addEventListener).toHaveBeenCalledTimes(1);
  unmount();
  expect(removeEventListener).toHaveBeenCalledTimes(1);
  expect(removeEventListener.mock.calls[0][1]).toBe(
    addEventListener.mock.calls[0][1],
  );
  expect(listeners).toHaveLength(0);
});

test("?tier= changes the tier in development only", () => {
  window.history.replaceState({}, "", "/house?tier=low");
  try {
    // The test environment is not development, so the address is ignored.
    expect(renderHook(() => useHouseTier()).result.current).toBe("high");
    vi.stubEnv("NODE_ENV", "development");
    expect(renderHook(() => useHouseTier()).result.current).toBe("low");
  } finally {
    vi.unstubAllEnvs();
    window.history.replaceState({}, "", "/");
  }
});

test("the server HTML already has a real link to /details", () => {
  // renderToString uses the server snapshot, which says "checking".
  const html = renderToString(<HouseCanvasLoader />);
  expect(html).toContain('href="/details"');
  expect(html).toContain("Loading the house");
  expect(canvasLoaded.value).toBe(false);
});

test("the none tier shows the message and both links, and never loads the Canvas", async () => {
  reduced = true;
  render(<HouseCanvasLoader />);
  expect(
    screen.getByRole("link", { name: "Open the plain page" }).getAttribute("href"),
  ).toBe("/details");
  expect(
    screen.getByRole("link", { name: "Watch the story" }).getAttribute("href"),
  ).toBe("/story");
  expect(screen.queryByTestId("canvas")).toBeNull();
  // Give a possible dynamic import time to run, then check it did not.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.queryByTestId("canvas")).toBeNull();
  expect(canvasLoaded.value).toBe(false);
});

// These two come after the tests that check the Canvas was never loaded, because
// the Canvas stand-in counts as loaded from its first import on.
test("the high tier loads the Canvas and gives it the tier", async () => {
  render(<HouseCanvasLoader />);
  const canvas = await screen.findByTestId("canvas");
  expect(canvas.getAttribute("data-tier")).toBe("high");
});

test("the loader gives the Canvas the tier forced by ?tier= in development", async () => {
  window.history.replaceState({}, "", "/house?tier=low");
  vi.stubEnv("NODE_ENV", "development");
  try {
    render(<HouseCanvasLoader />);
    const canvas = await screen.findByTestId("canvas");
    expect(canvas.getAttribute("data-tier")).toBe("low");
  } finally {
    vi.unstubAllEnvs();
    window.history.replaceState({}, "", "/");
  }
});

test("the fallback text has no colon and no pipe", () => {
  for (const state of ["loading", "none"] as const) {
    const { container, unmount } = render(<HouseFallback state={state} />);
    const text = container.textContent ?? "";
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain(":");
    expect(text).not.toContain("|");
    unmount();
  }
});

test("the loading state has the link to /details and no link to /story", () => {
  render(<HouseFallback state="loading" />);
  expect(screen.getByRole("link", { name: "Open the plain page" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Watch the story" })).toBeNull();
});
