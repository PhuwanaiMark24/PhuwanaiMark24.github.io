// Reading the device. A small fake window stands in for the browser.
import { describe, expect, test, vi } from "vitest";
import {
  REDUCED_MOTION_QUERY,
  detectWebGL,
  readCapabilities,
} from "@/components/house/readCapabilities";

type FakeOptions = {
  contexts?: Record<string, unknown>;
  throws?: boolean;
  reduced?: boolean;
  navigator?: Record<string, unknown>;
  screen?: { width: number; height: number };
};

function fakeWindow(options: FakeOptions = {}) {
  const getContext = vi.fn((name: string) => {
    if (options.throws) throw new Error("no canvas");
    return options.contexts?.[name] ?? null;
  });
  const matchMedia = vi.fn((query: string) => ({
    matches: query === REDUCED_MOTION_QUERY ? Boolean(options.reduced) : false,
  }));
  const win = {
    document: { createElement: () => ({ getContext }) },
    matchMedia,
    navigator: { maxTouchPoints: 0, hardwareConcurrency: 8, ...options.navigator },
    screen: options.screen ?? { width: 1440, height: 900 },
  };
  return { win: win as unknown as Window, getContext, matchMedia };
}

describe("detectWebGL", () => {
  test("true when webgl2 is available", () => {
    const { win } = fakeWindow({ contexts: { webgl2: {} } });
    expect(detectWebGL(win)).toBe(true);
  });

  test("falls back to the older webgl", () => {
    const { win } = fakeWindow({ contexts: { webgl: {} } });
    expect(detectWebGL(win)).toBe(true);
  });

  test("false when no context can be made", () => {
    const { win } = fakeWindow();
    expect(detectWebGL(win)).toBe(false);
  });

  test("false (not a crash) when the browser throws", () => {
    const { win } = fakeWindow({ throws: true });
    expect(detectWebGL(win)).toBe(false);
  });

  test("gives the test context back", () => {
    const loseContext = vi.fn();
    const context = { getExtension: () => ({ loseContext }) };
    const { win } = fakeWindow({ contexts: { webgl2: context } });
    detectWebGL(win);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  test("asks the browser only once per window", () => {
    const { win, getContext } = fakeWindow({ contexts: { webgl2: {} } });
    detectWebGL(win);
    detectWebGL(win);
    expect(getContext).toHaveBeenCalledTimes(1);
  });
});

describe("readCapabilities", () => {
  test("reads memory, cores, touch, reduced motion and the shorter screen side", () => {
    const { win } = fakeWindow({
      reduced: true,
      navigator: { deviceMemory: 4, hardwareConcurrency: 6, maxTouchPoints: 5 },
      screen: { width: 844, height: 390 },
    });
    expect(readCapabilities(win, true)).toEqual({
      webgl: true,
      reducedMotion: true,
      deviceMemory: 4,
      cores: 6,
      screenWidth: 390,
      touch: true,
    });
  });

  test("a browser without deviceMemory gives undefined, not a bad value", () => {
    const { win } = fakeWindow();
    const caps = readCapabilities(win, false);
    expect(caps.deviceMemory).toBeUndefined();
    expect(caps.webgl).toBe(false);
    expect(caps.touch).toBe(false);
    expect(caps.reducedMotion).toBe(false);
  });
});
