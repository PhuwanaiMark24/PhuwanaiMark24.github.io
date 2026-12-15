// The quality tiers are plain functions, so no WebGL is needed.
import { describe, expect, test } from "vitest";
import {
  pickTier,
  thresholds,
  tierOverride,
  tierSettings,
  type Capabilities,
} from "@/components/house/tiers";

// A strong desktop. Each test changes only the value it cares about.
const desktop: Capabilities = {
  webgl: true,
  reducedMotion: false,
  deviceMemory: 8,
  cores: 8,
  screenWidth: 1440,
  touch: false,
};

describe("pickTier", () => {
  test("a strong desktop gets high", () => {
    expect(pickTier(desktop)).toBe("high");
  });

  test("no WebGL gives none", () => {
    expect(pickTier({ ...desktop, webgl: false })).toBe("none");
  });

  test("reduced motion always gives none, even on a strong desktop", () => {
    expect(pickTier({ ...desktop, reducedMotion: true })).toBe("none");
    expect(pickTier({ ...desktop, reducedMotion: true, deviceMemory: undefined })).toBe("none");
  });

  test("a phone with a touch screen narrower than the limit gets low", () => {
    const phone = { ...desktop, touch: true, screenWidth: 390 };
    expect(pickTier(phone)).toBe("low");
  });

  test("a wide touch screen (a tablet or a touch laptop) can still be high", () => {
    expect(pickTier({ ...desktop, touch: true, screenWidth: 1280 })).toBe("high");
  });

  test("a narrow window without touch is still high", () => {
    expect(pickTier({ ...desktop, screenWidth: 500 })).toBe("high");
  });

  test("little memory or few cores gives low", () => {
    expect(pickTier({ ...desktop, deviceMemory: 4 })).toBe("low");
    expect(pickTier({ ...desktop, cores: 4 })).toBe("low");
  });

  test("very little memory or very few cores gives none", () => {
    expect(pickTier({ ...desktop, deviceMemory: 2 })).toBe("none");
    expect(pickTier({ ...desktop, deviceMemory: 0.5 })).toBe("none");
    expect(pickTier({ ...desktop, cores: 2 })).toBe("none");
    expect(pickTier({ ...desktop, cores: 1 })).toBe("none");
  });
});

describe("values exactly on a threshold", () => {
  test("memory", () => {
    expect(pickTier({ ...desktop, deviceMemory: thresholds.noneMemoryGb })).toBe("none");
    expect(pickTier({ ...desktop, deviceMemory: thresholds.noneMemoryGb + 0.1 })).toBe("low");
    expect(pickTier({ ...desktop, deviceMemory: thresholds.lowMemoryGb })).toBe("low");
    expect(pickTier({ ...desktop, deviceMemory: thresholds.lowMemoryGb + 0.1 })).toBe("high");
  });

  test("cores", () => {
    expect(pickTier({ ...desktop, cores: thresholds.noneCores })).toBe("none");
    expect(pickTier({ ...desktop, cores: thresholds.noneCores + 1 })).toBe("low");
    expect(pickTier({ ...desktop, cores: thresholds.lowCores })).toBe("low");
    expect(pickTier({ ...desktop, cores: thresholds.lowCores + 1 })).toBe("high");
  });

  test("touch width: the limit itself is not narrow", () => {
    const touch = { ...desktop, touch: true };
    expect(pickTier({ ...touch, screenWidth: thresholds.lowTouchWidth - 1 })).toBe("low");
    expect(pickTier({ ...touch, screenWidth: thresholds.lowTouchWidth })).toBe("high");
  });
});

describe("missing values never count as bad", () => {
  test("no memory and no cores (Safari and Firefox) on a big screen is high", () => {
    expect(pickTier({ ...desktop, deviceMemory: undefined, cores: undefined })).toBe("high");
  });

  test("missing memory with enough cores is high", () => {
    expect(pickTier({ ...desktop, deviceMemory: undefined })).toBe("high");
  });

  test("a missing value does not hide a weak one", () => {
    expect(pickTier({ ...desktop, deviceMemory: undefined, cores: 2 })).toBe("none");
    expect(pickTier({ ...desktop, cores: undefined, deviceMemory: 4 })).toBe("low");
  });

  test("nonsense numbers (0, NaN, negative) are treated as missing", () => {
    expect(pickTier({ ...desktop, deviceMemory: 0, cores: 0 })).toBe("high");
    expect(pickTier({ ...desktop, deviceMemory: NaN, cores: -1 })).toBe("high");
  });
});

describe("tierOverride", () => {
  test("works in development for each tier", () => {
    expect(tierOverride("development", "?tier=high")).toBe("high");
    expect(tierOverride("development", "?tier=low")).toBe("low");
    expect(tierOverride("development", "?tier=none")).toBe("none");
  });

  test("never works in production or test", () => {
    expect(tierOverride("production", "?tier=low")).toBeNull();
    expect(tierOverride("test", "?tier=low")).toBeNull();
    expect(tierOverride(undefined, "?tier=low")).toBeNull();
  });

  test("ignores a missing or unknown value", () => {
    expect(tierOverride("development", "")).toBeNull();
    expect(tierOverride("development", "?tier=ultra")).toBeNull();
    expect(tierOverride("development", "?glb=1")).toBeNull();
  });
});

describe("tierSettings", () => {
  test("high is the full look", () => {
    expect(tierSettings("high")).toEqual({
      dpr: [1, 2],
      textureSize: 2048,
      effects: "full",
      embedTv: true,
    });
  });

  test("low is lighter and does not embed the TV", () => {
    expect(tierSettings("low")).toEqual({
      dpr: [1, 1.5],
      textureSize: 1024,
      effects: "essential",
      embedTv: false,
    });
  });

  test("none never embeds the TV and never asks for more than low", () => {
    const none = tierSettings("none");
    const low = tierSettings("low");
    expect(none.embedTv).toBe(false);
    expect(none.dpr[1]).toBeLessThanOrEqual(low.dpr[1]);
    expect(none.textureSize).toBeLessThanOrEqual(low.textureSize);
  });
});
