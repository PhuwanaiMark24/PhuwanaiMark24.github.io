// Quality tiers of the 3D house (ADR-0004, DESIGN-v3 section 5). Plain functions
// that need no WebGL, so tests can run them. Reading the real browser is done
// elsewhere; this file only decides.

export type Tier = "high" | "low" | "none";

export type Capabilities = {
  webgl: boolean;
  reducedMotion: boolean;
  // Gigabytes, as the browser reports it. Safari and Firefox do not report it.
  deviceMemory?: number;
  // Logical cores. May be missing too.
  cores?: number;
  // Width of the screen in CSS pixels.
  screenWidth: number;
  touch: boolean;
};

// The only place with the numbers. They are a first guess and will be checked
// on real phones (ticket 43), so changing one value here is all it takes.
export const thresholds = {
  // At or below these, the device is too weak for 3D.
  noneMemoryGb: 2,
  noneCores: 2,
  // At or below these, the device gets the low tier.
  lowMemoryGb: 4,
  lowCores: 4,
  // A touch screen narrower than this gets the low tier.
  lowTouchWidth: 768,
};

// A missing or nonsense value is "unknown", and unknown never counts as bad.
function atMost(value: number | undefined, limit: number): boolean {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return false;
  }
  return value <= limit;
}

export function pickTier(caps: Capabilities): Tier {
  if (!caps.webgl) return "none";
  if (caps.reducedMotion) return "none";
  if (
    atMost(caps.deviceMemory, thresholds.noneMemoryGb) ||
    atMost(caps.cores, thresholds.noneCores)
  ) {
    return "none";
  }
  if (
    atMost(caps.deviceMemory, thresholds.lowMemoryGb) ||
    atMost(caps.cores, thresholds.lowCores) ||
    (caps.touch && caps.screenWidth < thresholds.lowTouchWidth)
  ) {
    return "low";
  }
  return "high";
}

// A way to try a tier on any machine, for example `/house?tier=low` on a desktop.
// It works only in development (the caller passes NODE_ENV), so a visitor of the
// live site can never use it. Returns null when there is nothing to override.
export function tierOverride(
  nodeEnv: string | undefined,
  search: string,
): Tier | null {
  if (nodeEnv !== "development") return null;
  const value = new URLSearchParams(search).get("tier");
  return value === "high" || value === "low" || value === "none" ? value : null;
}

export type TierSettings = {
  // Min and max pixel ratio for the Canvas.
  dpr: [number, number];
  // Texture size per room, in pixels (used when the real house arrives).
  textureSize: number;
  effects: "full" | "essential";
  // Whether the TV may hold v2 in an iframe.
  embedTv: boolean;
};

// What each tier changes. There is no shadow setting because the light is baked
// in Blender. `none` never draws, so it carries the low values as a safe default.
export function tierSettings(tier: Tier): TierSettings {
  if (tier === "high") {
    return { dpr: [1, 2], textureSize: 2048, effects: "full", embedTv: true };
  }
  return { dpr: [1, 1.5], textureSize: 1024, effects: "essential", embedTv: false };
}
