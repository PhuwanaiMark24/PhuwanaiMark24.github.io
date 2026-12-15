"use client";

import { useSyncExternalStore } from "react";
import {
  REDUCED_MOTION_QUERY,
  detectWebGL,
  readCapabilities,
} from "./readCapabilities";
import { pickTier, tierOverride, type Tier } from "./tiers";

// "checking" is what the server and the first render say. The real answer needs
// the browser, so it is never known on the server.
export type TierState = Tier | "checking";

// Only the reduced motion setting can change while the page is open (the
// visitor flips it in the system settings). Everything else stays the same.
function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Returns a plain string, so React can compare two answers with ===. An object
// built fresh on every call would make React render again and again.
function getSnapshot(): TierState {
  // `?tier=` is a development-only way to try a tier (tierOverride checks it).
  const forced = tierOverride(process.env.NODE_ENV, window.location.search);
  if (forced) return forced;
  return pickTier(readCapabilities(window, detectWebGL(window)));
}

function getServerSnapshot(): TierState {
  return "checking";
}

// The quality tier of this device. Re-renders when the reduced motion setting
// changes.
export function useHouseTier(): TierState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
