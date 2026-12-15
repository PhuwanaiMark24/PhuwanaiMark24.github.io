import type { Capabilities } from "./tiers";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// Some browsers (Chromium) report the memory of the device. Others do not, so the
// field is optional in the type.
type NavigatorWithMemory = Navigator & { deviceMemory?: number };

// Remember the answer per window: WebGL support does not change while a page is
// open, and making a test canvas on every render would be wasteful.
const webglAnswers = new WeakMap<object, boolean>();

// Asks the browser for a WebGL context on a throw-away canvas. Any error means
// "no WebGL", never a crash.
export function detectWebGL(win: Window): boolean {
  const known = webglAnswers.get(win);
  if (known !== undefined) return known;

  let supported = false;
  try {
    const canvas = win.document.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    supported = context !== null && context !== undefined;
    // Give the context back at once, so this test never uses up one of the few
    // contexts a browser allows.
    const lose = (context as WebGLRenderingContext | null)?.getExtension?.(
      "WEBGL_lose_context",
    );
    lose?.loseContext();
  } catch {
    supported = false;
  }

  webglAnswers.set(win, supported);
  return supported;
}

// Reads the facts about this device that `pickTier` needs. It takes the window
// as an argument (instead of using the global) so tests can pass a small fake.
export function readCapabilities(win: Window, webgl: boolean): Capabilities {
  const nav = win.navigator as NavigatorWithMemory;
  return {
    webgl,
    reducedMotion: win.matchMedia(REDUCED_MOTION_QUERY).matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    // The shorter side, so a phone held sideways still counts as a phone.
    screenWidth: Math.min(win.screen.width, win.screen.height),
    touch: nav.maxTouchPoints > 0,
  };
}
